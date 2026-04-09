use soroban_sdk::{Error, Symbol};

pub const ALREADY_INITIALIZED: Error = Error::from_contract_error(1);
pub const NOT_INITIALIZED: Error = Error::from_contract_error(2);
pub const UNAUTHORIZED: Error = Error::from_contract_error(3);
pub const CERTIFICATE_NOT_FOUND: Error = Error::from_contract_error(4);
pub const CERTIFICATE_ALREADY_REVOKED: Error = Error::from_contract_error(5);
pub const CERTIFICATE_EXPIRED: Error = Error::from_contract_error(6);
pub const INVALID_ISSUER: Error = Error::from_contract_error(7);
pub const INVALID_RECIPIENT: Error = Error::from_contract_error(8);
pub const INVALID_CERTIFICATE_TYPE: Error = Error::from_contract_error(9);
pub const METADATA_TOO_LARGE: Error = Error::from_contract_error(10);
pub const VERIFICATION_CODE_EXISTS: Error = Error::from_contract_error(11);
pub const INSUFFICIENT_PRIVILEGES: Error = Error::from_contract_error(12);
pub const CONTRACT_PAUSED: Error = Error::from_contract_error(13);

// Error messages for debugging
pub fn get_error_message(error_code: u32) -> Symbol {
    match error_code {
        1 => Symbol::short(&"Contract already initialized"),
        2 => Symbol::short(&"Contract not initialized"),
        3 => Symbol::short(&"Unauthorized access"),
        4 => Symbol::short(&"Certificate not found"),
        5 => Symbol::short(&"Certificate already revoked"),
        6 => Symbol::short(&"Certificate has expired"),
        7 => Symbol::short(&"Invalid issuer address"),
        8 => Symbol::short(&"Invalid recipient address"),
        9 => Symbol::short(&"Invalid certificate type"),
        10 => Symbol::short(&"Metadata exceeds maximum size"),
        11 => Symbol::short(&"Verification code already exists"),
        12 => Symbol::short(&"Insufficient privileges"),
        13 => Symbol::short(&"Contract is currently paused"),
        _ => Symbol::short(&"Unknown error"),
    }
}
