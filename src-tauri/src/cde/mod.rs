//! A local common data environment (CDE) in the spirit of ISO 19650: project folders with agreed naming,
//! status and revision codes, a delivery plan with state transitions, issues exchanged as BCF, and a
//! hash-chained change log. Everything stays on the user's computer, in the project folder.

pub mod audit;
pub mod bcf;
pub mod model;
pub mod naming;
pub mod presets;
pub mod safe;
pub mod store;
pub mod table;
pub mod xml;
