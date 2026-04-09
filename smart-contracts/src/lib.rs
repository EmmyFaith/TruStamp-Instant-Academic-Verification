pub mod certificate;
pub mod types;
pub mod errors;

use soroban_sdk::{contract, contractimpl, Address, Env, Symbol};

use crate::certificate::CertificateContract;
use crate::types::{CertificateData, CertificateStatus, VerificationResult};

#[contract]
pub struct TruStampCertificates;

#[contractimpl]
impl TruStampCertificates {
    // Contract initialization
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&Symbol::new(&env, "admin")) {
            panic!("Contract already initialized");
        }
        
        env.storage().instance().set(&Symbol::new(&env, "admin"), &admin);
        env.storage().instance().set(&Symbol::new(&env, "certificate_counter"), &0u64);
    }

    // Issue a new certificate
    pub fn issue_certificate(
        env: Env,
        issuer: Address,
        recipient: Address,
        certificate_data: CertificateData,
    ) -> u64 {
        // Verify issuer is authorized (in production, this would check against a registry)
        Self::require_authorized_issuer(&env, &issuer);

        // Generate unique certificate ID
        let counter: u64 = env.storage().instance()
            .get(&Symbol::new(&env, "certificate_counter"))
            .unwrap_or(0);
        let certificate_id = counter + 1;
        
        env.storage().instance().set(&Symbol::new(&env, "certificate_counter"), &certificate_id);

        // Create certificate record
        let mut cert_data = certificate_data;
        cert_data.certificate_id = certificate_id;
        cert_data.status = CertificateStatus::Issued;
        cert_data.issued_at = env.ledger().timestamp();
        cert_data.transaction_hash = env.ledger().sequence();

        // Store certificate
        let cert_key = Self::certificate_key(&env, certificate_id);
        env.storage().instance().set(&cert_key, &cert_data);

        // Add to recipient's certificates
        let recipient_certs_key = Self::recipient_certificates_key(&env, &recipient);
        let mut recipient_certs: Vec<u64> = env.storage().instance()
            .get(&recipient_certs_key)
            .unwrap_or_default();
        recipient_certs.push_back(certificate_id);
        env.storage().instance().set(&recipient_certs_key, &recipient_certs);

        // Add to issuer's certificates
        let issuer_certs_key = Self::issuer_certificates_key(&env, &issuer);
        let mut issuer_certs: Vec<u64> = env.storage().instance()
            .get(&issuer_certs_key)
            .unwrap_or_default();
        issuer_certs.push_back(certificate_id);
        env.storage().instance().set(&issuer_certs_key, &issuer_certs);

        certificate_id
    }

    // Verify a certificate
    pub fn verify_certificate(
        env: Env,
        certificate_id: u64,
    ) -> VerificationResult {
        let cert_key = Self::certificate_key(&env, certificate_id);
        
        if let Some(certificate) = env.storage().instance().get::<_, CertificateData>(&cert_key) {
            // Check if certificate is revoked or expired
            if certificate.status == CertificateStatus::Revoked {
                return VerificationResult {
                    is_valid: false,
                    reason: Some("Certificate has been revoked".to_string()),
                    verified_at: env.ledger().timestamp(),
                };
            }

            if let Some(expiry_date) = certificate.expiry_date {
                if env.ledger().timestamp() > expiry_date {
                    return VerificationResult {
                        is_valid: false,
                        reason: Some("Certificate has expired".to_string()),
                        verified_at: env.ledger().timestamp(),
                    };
                }
            }

            // Certificate is valid
            VerificationResult {
                is_valid: true,
                reason: None,
                verified_at: env.ledger().timestamp(),
            }
        } else {
            VerificationResult {
                is_valid: false,
                reason: Some("Certificate not found".to_string()),
                verified_at: env.ledger().timestamp(),
            }
        }
    }

    // Revoke a certificate
    pub fn revoke_certificate(
        env: Env,
        certificate_id: u64,
        issuer: Address,
        reason: String,
    ) {
        let cert_key = Self::certificate_key(&env, certificate_id);
        
        if let Some(mut certificate) = env.storage().instance().get::<_, CertificateData>(&cert_key) {
            // Verify issuer authorization
            Self::require_authorized_issuer(&env, &issuer);
            
            // Verify issuer is the original issuer
            if certificate.issuer != issuer {
                panic!("Only the original issuer can revoke this certificate");
            }

            // Update certificate status
            certificate.status = CertificateStatus::Revoked;
            certificate.revoked_at = Some(env.ledger().timestamp());
            certificate.revocation_reason = Some(reason);

            env.storage().instance().set(&cert_key, &certificate);
        } else {
            panic!("Certificate not found");
        }
    }

    // Get certificate details
    pub fn get_certificate(
        env: Env,
        certificate_id: u64,
    ) -> Option<CertificateData> {
        let cert_key = Self::certificate_key(&env, certificate_id);
        env.storage().instance().get(&cert_key)
    }

    // Get certificates for recipient
    pub fn get_recipient_certificates(
        env: Env,
        recipient: Address,
    ) -> Vec<u64> {
        let recipient_certs_key = Self::recipient_certificates_key(&env, &recipient);
        env.storage().instance()
            .get(&recipient_certs_key)
            .unwrap_or_default()
    }

    // Get certificates for issuer
    pub fn get_issuer_certificates(
        env: Env,
        issuer: Address,
    ) -> Vec<u64> {
        let issuer_certs_key = Self::issuer_certificates_key(&env, &issuer);
        env.storage().instance()
            .get(&issuer_certs_key)
            .unwrap_or_default()
    }

    // Add authorized issuer (admin only)
    pub fn add_authorized_issuer(
        env: Env,
        admin: Address,
        issuer: Address,
    ) {
        Self::require_admin(&env, &admin);

        let issuers_key = Symbol::new(&env, "authorized_issuers");
        let mut issuers: Vec<Address> = env.storage().instance()
            .get(&issuers_key)
            .unwrap_or_default();
        
        if !issuers.contains(&issuer) {
            issuers.push_back(issuer);
            env.storage().instance().set(&issuers_key, &issuers);
        }
    }

    // Remove authorized issuer (admin only)
    pub fn remove_authorized_issuer(
        env: Env,
        admin: Address,
        issuer: Address,
    ) {
        Self::require_admin(&env, &admin);

        let issuers_key = Symbol::new(&env, "authorized_issuers");
        let mut issuers: Vec<Address> = env.storage().instance()
            .get(&issuers_key)
            .unwrap_or_default();
        
        let index = issuers.iter().position(|&x| x == issuer);
        if let Some(i) = index {
            issuers.remove(i);
            env.storage().instance().set(&issuers_key, &issuers);
        }
    }

    // Helper functions
    fn certificate_key(env: &Env, certificate_id: u64) -> Symbol {
        Symbol::new(env, &format!("cert_{}", certificate_id))
    }

    fn recipient_certificates_key(env: &Env, recipient: &Address) -> Symbol {
        Symbol::new(env, &format!("recipient_{}", recipient))
    }

    fn issuer_certificates_key(env: &Env, issuer: &Address) -> Symbol {
        Symbol::new(env, &format!("issuer_{}", issuer))
    }

    fn require_admin(env: &Env, address: &Address) {
        let admin_key = Symbol::new(env, "admin");
        if let Some(admin) = env.storage().instance().get::<_, Address>(&admin_key) {
            if admin != *address {
                panic!("Admin access required");
            }
        } else {
            panic!("Contract not initialized");
        }
    }

    fn require_authorized_issuer(env: &Env, issuer: &Address) {
        let issuers_key = Symbol::new(env, "authorized_issuers");
        if let Some(issuers) = env.storage().instance().get::<_, Vec<Address>>(&issuers_key) {
            if !issuers.contains(issuer) {
                panic!("Issuer not authorized");
            }
        } else {
            // For testing purposes, allow any issuer
            // In production, this should be strictly enforced
        }
    }
}
