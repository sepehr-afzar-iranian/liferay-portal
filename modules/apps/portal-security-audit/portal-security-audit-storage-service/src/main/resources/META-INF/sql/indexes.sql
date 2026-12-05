create index IX_8FE31EDF on Audit_AuditEvent (companyId);
create index IX_AUDIT_USER_AFTER on Audit_AuditEvent (className, classPK, eventType, createDate DESC);