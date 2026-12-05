/**
 * Copyright (c) 2000-present Liferay, Inc. All rights reserved.
 *
 * This library is free software; you can redistribute it and/or modify it under
 * the terms of the GNU Lesser General Public License as published by the Free
 * Software Foundation; either version 2.1 of the License, or (at your option)
 * any later version.
 *
 * This library is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
 * FOR A PARTICULAR PURPOSE. See the GNU Lesser General Public License for more
 * details.
 */

import ClayAlert from '@clayui/alert';
import ClayButton from '@clayui/button';
import ClayLoadingIndicator from '@clayui/loading-indicator';
import ClayModal, {useModal} from '@clayui/modal';
import ClayTable from '@clayui/table';
import {createResourceURL, fetch} from 'frontend-js-web';
import React, {useEffect, useState} from 'react';

import {getEventTypeSeverity} from './constants';

export default function AuditEventDetailModal({
	eventSummary,
	getAuditEventURL,
	onClose,
	spritemap,
}) {
	const [detail, setDetail] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [copied, setCopied] = useState(false);

	const {observer, onClose: handleModalClose} = useModal({
		onClose,
	});

	useEffect(() => {
		let cancelled = false;

		setLoading(true);
		setError(null);

		const url = createResourceURL(getAuditEventURL, {
			auditEventId: eventSummary.auditEventId,
		});

		fetch(url.toString())
			.then((response) => {
				if (!response.ok) {
					throw new Error(`HTTP ${response.status}`);
				}

				return response.json();
			})
			.then((data) => {
				if (cancelled) {
					return;
				}

				if (data.error) {
					setError(Liferay.Language.get(data.error));
				}
				else {
					setDetail(data);
				}
			})
			.catch(() => {
				if (!cancelled) {
					setError(
						Liferay.Language.get('the-event-could-not-be-found')
					);
				}
			})
			.finally(() => {
				if (!cancelled) {
					setLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [eventSummary.auditEventId, getAuditEventURL]);

	const formatRawJson = (raw) => {
		if (!raw || raw === 'null') {
			return '';
		}

		try {
			return JSON.stringify(JSON.parse(raw), null, 2);
		}
		catch (e) {
			return raw;
		}
	};

	const handleCopyRaw = () => {
		if (!detail || !detail.additionalInfo || !detail.additionalInfo.raw) {
			return;
		}

		const formatted = formatRawJson(detail.additionalInfo.raw);

		if (navigator.clipboard && navigator.clipboard.writeText) {
			navigator.clipboard.writeText(formatted).then(() => {
				setCopied(true);
				setTimeout(() => setCopied(false), 2000);
			});
		}
	};

	const data = detail || eventSummary;
	const severity = getEventTypeSeverity(data.eventType);
	const attributes =
		(detail && detail.additionalInfo && detail.additionalInfo.attributes) ||
		[];
	const entries =
		(detail && detail.additionalInfo && detail.additionalInfo.entries) ||
		[];
	const rawAdditionalInfo =
		detail && detail.additionalInfo ? detail.additionalInfo.raw : '';

	const readableAction =
		detail &&
		detail.eventTypeLabel &&
		detail.eventTypeLabel !== detail.eventType &&
		!detail.eventTypeLabel.startsWith('action.')
			? detail.eventTypeLabel
			: null;

	return (
		<ClayModal
			className="audit-detail-modal"
			dir="ltr"
			observer={observer}
			size="lg"
			spritemap={spritemap}
			style={{direction: 'ltr', textAlign: 'left'}}
		>
			<ClayModal.Header>
				<span
					className="audit-detail-header-content"
					dir="ltr"
					style={{direction: 'ltr', textAlign: 'left'}}
				>
					<span className="audit-detail-header-title">
						{Liferay.Language.get('audit-event-details')}
					</span>

					<span
						className={`audit-event-badge audit-event-badge--${severity}`}
					>
						<span aria-hidden="true" className="audit-status-dot" />

						<span className="audit-event-type-code">
							{data.eventType}
						</span>
					</span>

					{data.auditEventId && (
						<span className="audit-detail-header-id audit-monospace">
							{`#${data.auditEventId}`}
						</span>
					)}
				</span>
			</ClayModal.Header>

			<ClayModal.Body scrollable>
				{loading && <ClayLoadingIndicator />}

				{error && (
					<ClayAlert
						displayType="danger"
						spritemap={spritemap}
						title={Liferay.Language.get('error')}
					>
						{error}
					</ClayAlert>
				)}

				{!loading && !error && detail && (
					<div
						className="audit-detail-body"
						dir="ltr"
						style={{direction: 'ltr', textAlign: 'left'}}
					>
						<section className="audit-detail-section">
							<h4 className="audit-detail-section-title">
								{Liferay.Language.get('event-and-time')}
							</h4>

							<dl className="audit-detail-list row">
								<div className="audit-detail-item col-md-4 col-sm-6">
									<dt className="audit-detail-field-label">
										{Liferay.Language.get('create-date')}
									</dt>

									<dd className="audit-detail-field-value audit-tabular">
										{detail.createDate || '—'}
									</dd>
								</div>

								<div className="audit-detail-item col-md-4 col-sm-6">
									<dt className="audit-detail-field-label">
										{Liferay.Language.get(
											'resource-action'
										)}
									</dt>

									<dd className="audit-detail-field-value">
										<span className="audit-monospace">
											{detail.eventType}
										</span>

										{readableAction && (
											<span className="audit-subtext">
												{readableAction}
											</span>
										)}
									</dd>
								</div>

								<div className="audit-detail-item col-md-4 col-sm-6">
									<dt className="audit-detail-field-label">
										{Liferay.Language.get('event-id')}
									</dt>

									<dd className="audit-detail-field-value audit-monospace">
										{`#${detail.auditEventId}`}
									</dd>
								</div>

								{detail.message && (
									<div className="audit-detail-item col-12">
										<dt className="audit-detail-field-label">
											{Liferay.Language.get('message')}
										</dt>

										<dd className="audit-detail-field-value audit-detail-message">
											{detail.message}
										</dd>
									</div>
								)}
							</dl>
						</section>

						<section className="audit-detail-section">
							<h4 className="audit-detail-section-title">
								{Liferay.Language.get('actor-and-target')}
							</h4>

							<dl className="audit-detail-list row">
								<div className="audit-detail-item col-md-4 col-sm-6">
									<dt className="audit-detail-field-label">
										{Liferay.Language.get('user-name')}
									</dt>

									<dd className="audit-detail-field-value">
										<div>{detail.userName || '—'}</div>

										<span className="audit-monospace audit-subtext">
											{`#${detail.userId}`}
										</span>
									</dd>
								</div>

								<div className="audit-detail-item col-md-4 col-sm-6">
									<dt className="audit-detail-field-label">
										{Liferay.Language.get('resource-name')}
									</dt>

									<dd className="audit-detail-field-value">
										<div>
											{detail.shortClassName || '—'}
										</div>

										{detail.className && (
											<span className="audit-monospace audit-subtext">
												{detail.className}
											</span>
										)}
									</dd>
								</div>

								<div className="audit-detail-item col-md-4 col-sm-6">
									<dt className="audit-detail-field-label">
										{Liferay.Language.get('resource-id')}
									</dt>

									<dd className="audit-detail-field-value audit-monospace">
										{detail.classPK
											? `#${detail.classPK}`
											: '—'}
									</dd>
								</div>
							</dl>
						</section>

						<section className="audit-detail-section">
							<h4 className="audit-detail-section-title">
								{Liferay.Language.get('network-and-session')}
							</h4>

							<dl className="audit-detail-list row">
								<div className="audit-detail-item col-md-4 col-sm-6">
									<dt className="audit-detail-field-label">
										{Liferay.Language.get('client-ip')}
									</dt>

									<dd className="audit-detail-field-value audit-monospace">
										{detail.clientIP || '—'}
									</dd>
								</div>

								<div className="audit-detail-item col-md-4 col-sm-6">
									<dt className="audit-detail-field-label">
										{Liferay.Language.get('client-host')}
									</dt>

									<dd className="audit-detail-field-value audit-monospace">
										{detail.clientHost || '—'}
									</dd>
								</div>

								<div className="audit-detail-item col-md-4 col-sm-6">
									<dt className="audit-detail-field-label">
										{Liferay.Language.get('server-name')}
									</dt>

									<dd className="audit-detail-field-value audit-monospace">
										{detail.serverName
											? `${detail.serverName}${
													detail.serverPort > 0
														? `:${detail.serverPort}`
														: ''
											  }`
											: '—'}
									</dd>
								</div>

								<div className="audit-detail-item col-12">
									<dt className="audit-detail-field-label">
										{Liferay.Language.get('session-id')}
									</dt>

									<dd className="audit-detail-field-value audit-monospace">
										{detail.sessionID || '—'}
									</dd>
								</div>
							</dl>
						</section>

						{attributes.length > 0 && (
							<section className="audit-detail-section">
								<h4 className="audit-detail-section-title">
									{Liferay.Language.get(
										'additional-information'
									)}
								</h4>

								<div className="audit-diff-card">
									<ClayTable
										borderless
										className="audit-diff-table"
										responsive
									>
										<ClayTable.Head>
											<ClayTable.Row>
												<ClayTable.Cell headingCell>
													{Liferay.Language.get(
														'attribute'
													)}
												</ClayTable.Cell>

												<ClayTable.Cell headingCell>
													{Liferay.Language.get(
														'old-value'
													)}
												</ClayTable.Cell>

												<ClayTable.Cell headingCell>
													{Liferay.Language.get(
														'new-value'
													)}
												</ClayTable.Cell>
											</ClayTable.Row>
										</ClayTable.Head>

										<ClayTable.Body>
											{attributes.map((attr, index) => {
												const hasOld =
													attr.oldValue !== null &&
													attr.oldValue !==
														undefined &&
													String(attr.oldValue) !==
														'';
												const hasNew =
													attr.newValue !== null &&
													attr.newValue !==
														undefined &&
													String(attr.newValue) !==
														'';

												return (
													<ClayTable.Row
														key={`${attr.name}-${index}`}
													>
														<ClayTable.Cell className="audit-diff-attr audit-monospace">
															{attr.name}
														</ClayTable.Cell>

														<ClayTable.Cell>
															{hasOld ? (
																<span className="audit-diff-chip audit-diff-old audit-monospace">
																	{
																		attr.oldValue
																	}
																</span>
															) : (
																<span className="audit-diff-empty">
																	—
																</span>
															)}
														</ClayTable.Cell>

														<ClayTable.Cell>
															{hasNew ? (
																<span className="audit-diff-chip audit-diff-new audit-monospace">
																	{
																		attr.newValue
																	}
																</span>
															) : (
																<span className="audit-diff-empty">
																	—
																</span>
															)}
														</ClayTable.Cell>
													</ClayTable.Row>
												);
											})}
										</ClayTable.Body>
									</ClayTable>
								</div>
							</section>
						)}

						{entries.length > 0 && (
							<section className="audit-detail-section">
								{attributes.length === 0 && (
									<h4 className="audit-detail-section-title">
										{Liferay.Language.get(
											'additional-information'
										)}
									</h4>
								)}

								<div className="audit-diff-card">
									<ClayTable
										borderless
										className="audit-diff-table"
										responsive
									>
										<ClayTable.Head>
											<ClayTable.Row>
												<ClayTable.Cell headingCell>
													{Liferay.Language.get(
														'attribute'
													)}
												</ClayTable.Cell>

												<ClayTable.Cell headingCell>
													{Liferay.Language.get(
														'value'
													)}
												</ClayTable.Cell>
											</ClayTable.Row>
										</ClayTable.Head>

										<ClayTable.Body>
											{entries.map((entry, index) => (
												<ClayTable.Row
													key={`${entry.key}-${index}`}
												>
													<ClayTable.Cell className="audit-diff-attr audit-monospace">
														{entry.key}
													</ClayTable.Cell>

													<ClayTable.Cell className="audit-monospace">
														{entry.value || (
															<span className="audit-diff-empty">
																—
															</span>
														)}
													</ClayTable.Cell>
												</ClayTable.Row>
											))}
										</ClayTable.Body>
									</ClayTable>
								</div>
							</section>
						)}

						{rawAdditionalInfo &&
							rawAdditionalInfo !== 'null' &&
							rawAdditionalInfo.trim() !== '{}' && (
								<section className="audit-detail-section">
									<div className="audit-json-card">
										<div className="audit-json-header">
											<span className="audit-json-title">
												{Liferay.Language.get(
													'raw-json'
												)}
											</span>

											<ClayButton
												className="audit-json-copy-btn"
												displayType="secondary"
												onClick={handleCopyRaw}
												small
												type="button"
											>
												{copied
													? Liferay.Language.get(
															'copied'
													  )
													: Liferay.Language.get(
															'copy-json'
													  )}
											</ClayButton>
										</div>

										<pre className="audit-raw-json">
											{formatRawJson(rawAdditionalInfo)}
										</pre>
									</div>
								</section>
							)}
					</div>
				)}
			</ClayModal.Body>

			<ClayModal.Footer
				last={
					<ClayButton
						displayType="secondary"
						onClick={handleModalClose}
					>
						{Liferay.Language.get('close')}
					</ClayButton>
				}
			/>
		</ClayModal>
	);
}
