/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import PropTypes from 'prop-types';
import React from 'react';

import BaseNode from '../BaseNode';

export default function EndNode({
	data: {actions, description, newNode, notifications} = {},
	descriptionSidebar,
	id,
	...otherProps
}) {
	return (
		<BaseNode
			actions={actions}
			description={description}
			descriptionSidebar={descriptionSidebar}
			icon="flag-full"
			id={id}
			label={Liferay.Language.get('end')}
			newNode={newNode}
			nodeTypeClassName="end-node"
			notifications={notifications}
			type="end"
			{...otherProps}
		/>
	);
}

EndNode.propTypes = {
	data: PropTypes.object,
	descriptionSidebar: PropTypes.string,
	id: PropTypes.string,
};
