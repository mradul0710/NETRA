# NETRA Security & Institutional Privacy Model

## Authorized Monitoring Boundaries

NETRA is engineered exclusively for **institution-owned or explicitly authorized computer laboratory endpoints**.

### Strictly Prohibited Capabilities
- No covert surveillance or hidden background spying.
- No keylogging or credential harvesting.
- No unauthorized port scanning outside allowlisted private laboratory CIDRs.
- No HTTPS payload decryption or TLS man-in-the-middle interception.

## Telemetry Scope

1. **Endpoint Telemetry**: Operational resource counters (CPU, memory, disk, interface throughput), OS patch metadata, and approved process execution status.
2. **Network Metadata**: Flow volume, protocol distribution, and DNS/TLS SNI domain names only (HTTPS URL paths and encrypted payloads remain opaque).
3. **Authentication & RBAC**: Supports role separation (`Super Administrator`, `Administrator`, `SOC Analyst`, `Read-only Viewer`). Demo Mode uses an explicitly labeled local demo selector and must be replaced with signed JWT/OIDC verification in production.
4. **Secrets Management**: Credentials for PostgreSQL, JWT signing, Wazuh, and endpoint agents are supplied exclusively through environment variables (`.env`), never committed to Git.
