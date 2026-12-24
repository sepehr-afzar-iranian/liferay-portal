/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayAutocomplete from '@clayui/autocomplete';
import ClayDropDown from '@clayui/drop-down';
import ClayForm, {ClayInput} from '@clayui/form';
import PropTypes from 'prop-types';
import React, {useEffect, useMemo, useState} from 'react';

import {retrieveRoles} from '../../../../../util/fetchUtil';
export default function BaseRole({
	defaultFieldValue = {id: '', name: ''},
	inputLabel,
	selectLabel,
	updateSelectedItem,
}) {
	const [active, setActive] = useState(false);
	const [filter, setFilter] = useState(false);
	const [fieldValues, setFieldValues] = useState(defaultFieldValue);
	const [loading, setLoading] = useState(false);
	const [roleItems, setRoleItems] = useState([]);
	useEffect(() => {
		if (defaultFieldValue.name !== '') {
			setFieldValues((previousValues) => {
				const updatedValues = {...previousValues};
				updatedValues.name = defaultFieldValue.name;

				return updatedValues;
			});
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [defaultFieldValue]);
	useEffect(() => {
		// Promises, not async/await: 7.3 ships no regeneratorRuntime.

		setLoading(true);

		retrieveRoles()
			.then((response) => response.json())
			.then(({items = []}) => setRoleItems(items))
			.catch(() => {})
			.then(() => setLoading(false));
	}, []);
	const handleInputFocus = () => {
		setFilter(fieldValues.name === '');
		setActive(true);
	};
	const handleInputChange = (event) => {
		const name = event.target.value;

		if (!filter) {
			setFilter(true);
		}
		setFieldValues((previousValues) => ({
			...previousValues,
			name,
		}));
	};
	const filteredItems = useMemo(() => {
		return roleItems.filter((item) =>
			filter
				? item.name.toLowerCase().includes(fieldValues.name.toLowerCase())
				: item
		);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [fieldValues, roleItems]);
	const handleItemClick = (item) => {
		setFieldValues({id: String(item.id), name: item.name});
		setActive(false);
		updateSelectedItem(item);
	};

	return (
		<>
			<ClayForm.Group>
				<ClayAutocomplete>
					<label htmlFor="role-name">{selectLabel}</label>

					<ClayAutocomplete.Input
						autoComplete="off"
						id="role-name"
						onChange={(event) => handleInputChange(event)}
						onFocus={() => handleInputFocus()}
						placeholder={Liferay.Language.get('search')}
						value={fieldValues.name}
					/>

					<ClayAutocomplete.DropDown
						active={!!roleItems.length && active}
						closeOnClickOutside
						onSetActive={setActive}
					>
						<ClayDropDown.ItemList>
							{!roleItems.length && (
								<ClayDropDown.Item className="disabled">
									{Liferay.Language.get('no-results-found')}
								</ClayDropDown.Item>
							)}

							{!!roleItems.length &&
								filteredItems.map((item) => (
									<ClayAutocomplete.Item
										key={item.id}
										onClickCapture={() => {
											handleItemClick(item);
										}}
										value={item.name}
									/>
								))}
						</ClayDropDown.ItemList>
					</ClayAutocomplete.DropDown>

					{loading && <ClayAutocomplete.LoadingIndicator />}
				</ClayAutocomplete>
			</ClayForm.Group>
			<ClayForm.Group>
				<label htmlFor="role-id">
					{inputLabel}

					<span className="ml-1 mr-1 text-warning">*</span>
				</label>

				<ClayInput
					component="input"
					disabled
					id="role-id"
					type="text"
					value={fieldValues.id}
				/>
			</ClayForm.Group>
		</>
	);
}
BaseRole.propTypes = {
	inputLabel: PropTypes.string.isRequired,
	selectLabel: PropTypes.string.isRequired,
};
