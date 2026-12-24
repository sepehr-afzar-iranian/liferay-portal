/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayAutocomplete from '@clayui/autocomplete';
import ClayButton, {ClayButtonWithIcon} from '@clayui/button';
import ClayDropDown from '@clayui/drop-down';
import ClayForm, {ClayCheckbox} from '@clayui/form';
import ClayLoadingIndicator from '@clayui/loading-indicator';
import React, {useEffect, useRef, useState} from 'react';

import {retrieveRoles} from '../../../../../util/fetchUtil';
import {stringToBoolean, titleCase} from '../../../../../util/utils';
export function BaseRoleType({
	autoCreate,
	buttonName,
	errors,
	identifier,
	index,
	inputLabel,
	roleName,
	roleType = '',
	sectionsLength,
	setErrors,
	setSections,
	notificationIndex,
	updateSelectedItem = () => {},
}) {
	const [filterRoleName, setFilterRoleName] = useState(true);
	const [filterRoleType, setFilterRoleType] = useState(true);
	const [loading, setLoading] = useState(false);
	const [roleNameDropdownActive, setRoleNameDropdownActive] = useState(false);
	const [roleTypeDropdownActive, setRoleTypeDropdownActive] = useState(false);
	const [roles, setRoles] = useState([]);
	const [selectedRoleName, setSelectedRoleName] = useState(roleName);
	const [selectedRoleType, setSelectedRoleType] = useState(
		titleCase(roleType)
	);
	const toChecked = (value) =>
		value === undefined ? true : stringToBoolean(String(value));
	const mounted = useRef(false);
	const [checked, setChecked] = useState(toChecked(autoCreate));
	const checkRoleTypeErrors = (errors, selectedRoleName) => {
		const temp = errors?.roleName ? [...errors.roleName] : [];
		if (!temp[notificationIndex]) {
			temp[notificationIndex] = [];
		}
		if (!temp[notificationIndex][index]) {
			temp[notificationIndex][index] = false;
		}
		temp[notificationIndex][index] = selectedRoleName === '';

		return {...errors, roleName: temp};
	};
	const deleteSection = () => {
		setSections((prevSections) => {
			const newSections = prevSections.filter(
				(prevSection) => prevSection.identifier !== identifier
			);
			updateSelectedItem(newSections);

			return newSections;
		});
	};
	const getRolesInfo = () => {
		const rolesInfo = {};
		roles.forEach((item) => {
			const roleType = titleCase(item.roleType);
			if (!rolesInfo[roleType]) {
				rolesInfo[roleType] = [];
			}
			rolesInfo[roleType].push({
				roleName: item.name,
				roleType,
			});
		});

		return rolesInfo;
	};
	const filteredRoleNames = () => {
		if (!selectedRoleType) {
			return [];
		}

		return getRolesInfo()[selectedRoleType]
			? getRolesInfo()[selectedRoleType].filter((item) =>
					!filterRoleName
						? item
						: item?.roleName
								.toLowerCase()
								.includes(selectedRoleName?.toLowerCase())
			  )
			: [];
	};
	const filteredRoleTypes = () =>
		Object.keys(getRolesInfo()).filter((item) =>
			!filterRoleType
				? item
				: item
						.toLowerCase()
						.includes((selectedRoleType || '').toLowerCase())
		);
	const roleNameInputFocus = () => {
		setFilterRoleName(selectedRoleName === '');
		setRoleNameDropdownActive(true);
	};
	const roleNameInputChange = (event) => {
		event.persist();
		setFilterRoleName(true);
		setSelectedRoleName(event.target.value);
	};
	const roleNameItemUpdate = (item) => {
		if (item.roleName) {
			setSelectedRoleName(item.roleName);
			setRoleNameDropdownActive(false);
			setSections((prev) => {
				const newSections = [...prev];
				newSections[index] = {
					...newSections[index],
					...item,
				};
				updateSelectedItem(newSections);

				return newSections;
			});
		}
	};

	// The old role must not stay stored while the panel shows no name.

	const clearRoleName = (roleType) => {
		setSelectedRoleName('');
		setSections((prev) => {
			const newSections = [...prev];
			newSections[index] = {
				...newSections[index],
				roleName: '',
				roleType: roleType.toLowerCase(),
			};
			updateSelectedItem(newSections);

			return newSections;
		});
	};
	const roleTypeInputFocus = () => {
		setFilterRoleType(selectedRoleType === '');
		setRoleTypeDropdownActive(true);
	};
	const roleTypeInputChange = (event) => {
		event.persist();
		setFilterRoleType(true);
		setSelectedRoleType(event.target.value);
		clearRoleName(event.target.value);
	};
	const roleTypeItemClick = (item) => {
		setSelectedRoleType(item);
		setRoleTypeDropdownActive(false);
		clearRoleName(item);
	};
	useEffect(() => {
		if (selectedRoleName !== null) {
			setErrors((previous) =>
				checkRoleTypeErrors(previous, selectedRoleName)
			);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [selectedRoleName]);
	useEffect(() => {
		setChecked(toChecked(autoCreate));
		setSelectedRoleName(roleName);

		// Leave the type as it is being typed.

		setSelectedRoleType((previous) =>
			previous.toLowerCase() === roleType.toLowerCase()
				? previous
				: titleCase(roleType)
		);

		// Opening the section must not write back values it did not change.

		if (!mounted.current) {
			mounted.current = true;

			return;
		}

		roleNameItemUpdate({
			autoCreate,
			roleName,
			roleType: roleType.toLowerCase(),
		});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [autoCreate, roleName, roleType]);
	useEffect(() => {
		// Promises, not async/await: 7.3 ships no regeneratorRuntime.

		setLoading(true);

		retrieveRoles()
			.then((response) => response.json())
			.then(({items = []}) => setRoles(items))
			.catch(() => {})
			.then(() => setLoading(false));
	}, []);

	return (
		<>
			<ClayForm.Group>
				<ClayAutocomplete>
					<label htmlFor="role-type">{inputLabel}</label>

					{loading ? (
						<ClayLoadingIndicator
							displayType="secondary"
							size="sm"
						/>
					) : (
						<>
							<ClayAutocomplete.Input
								autoComplete="off"
								id="role-type"
								onChange={roleTypeInputChange}
								onFocus={() => roleTypeInputFocus()}
								value={selectedRoleType}
							/>

							<ClayAutocomplete.DropDown
								active={roleTypeDropdownActive}
								closeOnClickOutside
								onSetActive={setRoleTypeDropdownActive}
							>
								<ClayDropDown.ItemList>
									{!roles.length && (
										<ClayDropDown.Item className="disabled">
											{Liferay.Language.get(
												'no-results-found'
											)}
										</ClayDropDown.Item>
									)}

									{!!roles &&
										filteredRoleTypes().map(
											(item, index) => (
												<ClayAutocomplete.Item
													key={index}
													onClickCapture={() =>
														roleTypeItemClick(item)
													}
													value={item}
												/>
											)
										)}
								</ClayDropDown.ItemList>
							</ClayAutocomplete.DropDown>
						</>
					)}
				</ClayAutocomplete>
			</ClayForm.Group>
			<ClayForm.Group
				className={
					errors?.roleName?.[notificationIndex]?.[index]
						? 'has-error'
						: ''
				}
			>
				<ClayAutocomplete>
					<label htmlFor="role-name">
						{Liferay.Language.get('role-name')}

						<span className="ml-1 mr-1 text-warning">*</span>
					</label>

					{loading ? (
						<ClayLoadingIndicator
							displayType="secondary"
							size="sm"
						/>
					) : (
						<>
							<ClayAutocomplete.Input
								autoComplete="off"
								disabled={!selectedRoleType}
								id="role-name"
								onBlur={(event) => {
									const roleName = event.target.value;
									if (selectedRoleName?.trim() !== '') {
										roleNameItemUpdate({
											autoCreate: checked,
											roleName,
											roleType: selectedRoleType.toLowerCase(),
										});
									}
									else {
										clearRoleName(selectedRoleType);
									}
									setErrors((previous) =>
										checkRoleTypeErrors(
											previous,
											selectedRoleName
										)
									);
								}}
								onChange={roleNameInputChange}
								onFocus={() => roleNameInputFocus()}
								value={selectedRoleName}
							/>

							<ClayAutocomplete.DropDown
								active={roleNameDropdownActive}
								closeOnClickOutside
								onSetActive={setRoleNameDropdownActive}
							>
								<ClayDropDown.ItemList>
									{!roles.length && (
										<ClayDropDown.Item className="disabled">
											{Liferay.Language.get(
												'no-results-found'
											)}
										</ClayDropDown.Item>
									)}

									{!!roles &&
										filteredRoleNames().map(
											(item, index) => (
												<ClayAutocomplete.Item
													key={index}
													onMouseDown={() =>
														roleNameItemUpdate({
															autoCreate: checked,
															roleName:
																item.roleName,
															roleType: item.roleType.toLowerCase(),
														})
													}
													value={item.roleName}
												/>
											)
										)}
								</ClayDropDown.ItemList>
							</ClayAutocomplete.DropDown>
						</>
					)}
				</ClayAutocomplete>

				<ClayForm.FeedbackItem>
					{errors?.roleName?.[notificationIndex]?.[index] && (
						<>
							<ClayForm.FeedbackIndicator symbol="exclamation-full" />

							{Liferay.Language.get('this-field-is-required')}
						</>
					)}
				</ClayForm.FeedbackItem>
			</ClayForm.Group>
			<ClayForm.Group>
				<div className="spaced-items">
					<div className="auto-create">
						<ClayCheckbox
							checked={checked}
							className="mt-2"
							onChange={() => {
								setChecked((value) => {
									setSections((prev) => {
										const newSections = [...prev];
										newSections[index] = {
											...newSections[index],
											autoCreate: !value,
											roleName: selectedRoleName,
											roleType: selectedRoleType.toLowerCase(),
										};
										updateSelectedItem(newSections);

										return newSections;
									});

									return !value;
								});
							}}
						/>

						<span className="ml-2">
							{Liferay.Language.get('auto-create')}
						</span>
					</div>

					{sectionsLength > 1 && (
						<ClayButtonWithIcon
							aria-label={Liferay.Language.get('delete')}
							className="delete-button"
							displayType="unstyled"
							onClick={deleteSection}
							symbol="trash"
						/>
					)}
				</div>
			</ClayForm.Group>
			<div className="section-buttons-area">
				<ClayButton
					aria-label={buttonName}
					className="mr-3"
					displayType="secondary"
					onClick={() =>
						setSections((prev) => {
							return [
								...prev,
								{identifier: `${Date.now()}-${prev.length}`},
							];
						})
					}
				>
					{buttonName}
				</ClayButton>
			</div>
		</>
	);
}
