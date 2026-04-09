use soroban_sdk::{Address, String, Vec, Symbol};

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub enum CertificateStatus {
    Issued,
    Verified,
    Revoked,
    Expired,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub enum CertificateType {
    Degree,
    Certification,
    Certificate,
    Diploma,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct CertificateData {
    pub certificate_id: u64,
    pub title: String,
    pub certificate_type: CertificateType,
    pub issuer: Address,
    pub recipient: Address,
    pub issue_date: u64,
    pub expiry_date: Option<u64>,
    pub description: String,
    pub metadata: Vec<(Symbol, String)>,
    pub status: CertificateStatus,
    pub issued_at: u64,
    pub verified_at: Option<u64>,
    pub revoked_at: Option<u64>,
    pub revocation_reason: Option<String>,
    pub transaction_hash: u64,
    pub verification_code: String,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct VerificationResult {
    pub is_valid: bool,
    pub reason: Option<String>,
    pub verified_at: u64,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct CertificateVerification {
    pub certificate_id: u64,
    pub verifier: Address,
    pub timestamp: u64,
    pub result: VerificationResult,
}

#[derive(Clone, Debug, Eq, PartialEq)]
#[contracttype]
pub struct IssuerInfo {
    pub address: Address,
    pub name: String,
    pub institution: String,
    pub authorized: bool,
    pub added_at: u64,
}

impl CertificateData {
    pub fn new(
        title: String,
        certificate_type: CertificateType,
        issuer: Address,
        recipient: Address,
        issue_date: u64,
        description: String,
        metadata: Vec<(Symbol, String)>,
        verification_code: String,
    ) -> Self {
        Self {
            certificate_id: 0, // Will be set when issued
            title,
            certificate_type,
            issuer,
            recipient,
            issue_date,
            expiry_date: None,
            description,
            metadata,
            status: CertificateStatus::Issued,
            issued_at: 0, // Will be set when issued
            verified_at: None,
            revoked_at: None,
            revocation_reason: None,
            transaction_hash: 0, // Will be set when issued
            verification_code,
        }
    }

    pub fn is_valid(&self, current_time: u64) -> bool {
        match self.status {
            CertificateStatus::Issued | CertificateStatus::Verified => {
                if let Some(expiry) = self.expiry_date {
                    current_time <= expiry
                } else {
                    true
                }
            }
            CertificateStatus::Revoked | CertificateStatus::Expired => false,
        }
    }

    pub fn set_expiry_date(&mut self, expiry_date: u64) {
        self.expiry_date = Some(expiry_date);
    }

    pub fn revoke(&mut self, reason: String, timestamp: u64) {
        self.status = CertificateStatus::Revoked;
        self.revoked_at = Some(timestamp);
        self.revocation_reason = Some(reason);
    }

    pub fn verify(&mut self, timestamp: u64) {
        self.status = CertificateStatus::Verified;
        self.verified_at = Some(timestamp);
    }

    pub fn add_metadata(&mut self, key: Symbol, value: String) {
        self.metadata.push_back((key, value));
    }

    pub fn get_metadata(&self, key: &Symbol) -> Option<String> {
        for (k, v) in self.metadata.iter() {
            if k == key {
                return Some(v.clone());
            }
        }
        None
    }
}

impl VerificationResult {
    pub fn valid(verified_at: u64) -> Self {
        Self {
            is_valid: true,
            reason: None,
            verified_at,
        }
    }

    pub fn invalid(reason: String, verified_at: u64) -> Self {
        Self {
            is_valid: false,
            reason: Some(reason),
            verified_at,
        }
    }
}
