use soroban_sdk::{contract, contractimpl, Address, Env, Symbol};

use crate::types::{CertificateData, CertificateStatus, CertificateType, VerificationResult};
use crate::errors::*;

#[contract]
pub struct CertificateContract;

#[contractimpl]
impl CertificateContract {
    // Enhanced certificate issuance with validation
    pub fn issue_certificate_enhanced(
        env: Env,
        issuer: Address,
        recipient: Address,
        title: String,
        certificate_type: CertificateType,
        issue_date: u64,
        description: String,
        verification_code: String,
        metadata: Vec<(Symbol, String)>,
        expiry_date: Option<u64>,
    ) -> u64 {
        // Validate inputs
        Self::validate_certificate_inputs(
            &env,
            &issuer,
            &recipient,
            &title,
            &certificate_type,
            &verification_code,
            &metadata,
        );

        // Check if verification code is unique
        if Self::verification_code_exists(&env, &verification_code) {
            panic_with_error!(env, VERIFICATION_CODE_EXISTS);
        }

        // Generate certificate ID
        let counter: u64 = env.storage().instance()
            .get(&Symbol::new(&env, "certificate_counter"))
            .unwrap_or(0);
        let certificate_id = counter + 1;
        
        env.storage().instance().set(&Symbol::new(&env, "certificate_counter"), &certificate_id);

        // Create certificate
        let certificate = CertificateData::new(
            title,
            certificate_type,
            issuer,
            recipient,
            issue_date,
            description,
            metadata,
            verification_code,
        );

        let mut cert_data = certificate;
        cert_data.certificate_id = certificate_id;
        cert_data.issued_at = env.ledger().timestamp();
        cert_data.transaction_hash = env.ledger().sequence();

        if let Some(expiry) = expiry_date {
            cert_data.set_expiry_date(expiry);
        }

        // Store certificate
        let cert_key = Self::certificate_key(&env, certificate_id);
        env.storage().instance().set(&cert_key, &cert_data);

        // Store verification code mapping
        let vc_key = Self::verification_code_key(&env, &verification_code);
        env.storage().instance().set(&vc_key, &certificate_id);

        // Update recipient and issuer lists
        Self::add_to_recipient_certificates(&env, &recipient, certificate_id);
        Self::add_to_issuer_certificates(&env, &issuer, certificate_id);

        certificate_id
    }

    // Batch certificate verification
    pub fn verify_certificates_batch(
        env: Env,
        certificate_ids: Vec<u64>,
    ) -> Vec<VerificationResult> {
        let mut results = Vec::new(&env);
        
        for cert_id in certificate_ids.iter() {
            let result = Self::verify_certificate(env, cert_id);
            results.push_back(result);
        }
        
        results
    }

    // Get certificate by verification code
    pub fn get_certificate_by_verification_code(
        env: Env,
        verification_code: String,
    ) -> Option<CertificateData> {
        let vc_key = Self::verification_code_key(&env, &verification_code);
        
        if let Some(certificate_id) = env.storage().instance().get::<_, u64>(&vc_key) {
            let cert_key = Self::certificate_key(&env, certificate_id);
            env.storage().instance().get(&cert_key)
        } else {
            None
        }
    }

    // Get certificate statistics
    pub fn get_certificate_statistics(env: Env) -> CertificateStats {
        let counter: u64 = env.storage().instance()
            .get(&Symbol::new(&env, "certificate_counter"))
            .unwrap_or(0);

        let mut issued = 0;
        let mut verified = 0;
        let mut revoked = 0;
        let mut expired = 0;

        // In a real implementation, this would be more efficient with proper indexing
        for i in 1..=counter {
            let cert_key = Self::certificate_key(&env, i);
            if let Some(certificate) = env.storage().instance().get::<_, CertificateData>(&cert_key) {
                match certificate.status {
                    CertificateStatus::Issued => issued += 1,
                    CertificateStatus::Verified => verified += 1,
                    CertificateStatus::Revoked => revoked += 1,
                    CertificateStatus::Expired => expired += 1,
                }
            }
        }

        CertificateStats {
            total_issued: counter,
            currently_valid: issued + verified,
            revoked,
            expired,
        }
    }

    // Update certificate metadata
    pub fn update_certificate_metadata(
        env: Env,
        certificate_id: u64,
        issuer: Address,
        metadata_updates: Vec<(Symbol, String)>,
    ) {
        let cert_key = Self::certificate_key(&env, certificate_id);
        
        if let Some(mut certificate) = env.storage().instance().get::<_, CertificateData>(&cert_key) {
            // Verify issuer authorization
            if certificate.issuer != issuer {
                panic_with_error!(env, UNAUTHORIZED);
            }

            // Update metadata
            for (key, value) in metadata_updates.iter() {
                certificate.add_metadata(key.clone(), value.clone());
            }

            env.storage().instance().set(&cert_key, &certificate);
        } else {
            panic_with_error!(env, CERTIFICATE_NOT_FOUND);
        }
    }

    // Get certificates by type
    pub fn get_certificates_by_type(
        env: Env,
        certificate_type: CertificateType,
        limit: Option<u32>,
    ) -> Vec<u64> {
        let counter: u64 = env.storage().instance()
            .get(&Symbol::new(&env, "certificate_counter"))
            .unwrap_or(0);

        let mut result = Vec::new(&env);
        let max_count = limit.unwrap_or(counter as u32) as usize;

        for i in (1..=counter).rev() {
            if result.len() >= max_count {
                break;
            }

            let cert_key = Self::certificate_key(&env, i);
            if let Some(certificate) = env.storage().instance().get::<_, CertificateData>(&cert_key) {
                if certificate.certificate_type == certificate_type {
                    result.push_back(i);
                }
            }
        }

        result
    }

    // Helper functions
    fn validate_certificate_inputs(
        env: &Env,
        issuer: &Address,
        recipient: &Address,
        title: &String,
        certificate_type: &CertificateType,
        verification_code: &String,
        metadata: &Vec<(Symbol, String)>,
    ) {
        // Validate addresses
        if issuer == recipient {
            panic_with_error!(env, INVALID_ISSUER);
        }

        // Validate title
        if title.is_empty() {
            panic_with_error!(env, INVALID_CERTIFICATE_TYPE);
        }

        // Validate verification code
        if verification_code.is_empty() {
            panic_with_error!(env, VERIFICATION_CODE_EXISTS);
        }

        // Validate metadata size
        if metadata.len() > 100 {
            panic_with_error!(env, METADATA_TOO_LARGE);
        }
    }

    fn verification_code_exists(env: &Env, verification_code: &String) -> bool {
        let vc_key = Self::verification_code_key(env, verification_code);
        env.storage().instance().has(&vc_key)
    }

    fn verification_code_key(env: &Env, verification_code: &String) -> Symbol {
        Symbol::new(env, &format!("vc_{}", verification_code))
    }

    fn certificate_key(env: &Env, certificate_id: u64) -> Symbol {
        Symbol::new(env, &format!("cert_{}", certificate_id))
    }

    fn recipient_certificates_key(env: &Env, recipient: &Address) -> Symbol {
        Symbol::new(env, &format!("recipient_{}", recipient))
    }

    fn issuer_certificates_key(env: &Env, issuer: &Address) -> Symbol {
        Symbol::new(env, &format!("issuer_{}", issuer))
    }

    fn add_to_recipient_certificates(env: &Env, recipient: &Address, certificate_id: u64) {
        let recipient_certs_key = Self::recipient_certificates_key(env, recipient);
        let mut recipient_certs: Vec<u64> = env.storage().instance()
            .get(&recipient_certs_key)
            .unwrap_or_default();
        recipient_certs.push_back(certificate_id);
        env.storage().instance().set(&recipient_certs_key, &recipient_certs);
    }

    fn add_to_issuer_certificates(env: &Env, issuer: &Address, certificate_id: u64) {
        let issuer_certs_key = Self::issuer_certificates_key(env, issuer);
        let mut issuer_certs: Vec<u64> = env.storage().instance()
            .get(&issuer_certs_key)
            .unwrap_or_default();
        issuer_certs.push_back(certificate_id);
        env.storage().instance().set(&issuer_certs_key, &issuer_certs);
    }
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct CertificateStats {
    pub total_issued: u64,
    pub currently_valid: u64,
    pub revoked: u64,
    pub expired: u64,
}
