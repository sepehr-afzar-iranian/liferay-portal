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

package com.liferay.layout.admin.web.internal.util;

import com.liferay.petra.string.StringBundler;
import com.liferay.portal.json.JSONFactoryImpl;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.util.LocaleUtil;
import com.liferay.portal.test.rule.LiferayUnitTestRule;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.junit.Assert;
import org.junit.BeforeClass;
import org.junit.ClassRule;
import org.junit.Rule;
import org.junit.Test;

/**
 * @author Yousef Ghadiri
 */
public class LayoutAiTranslateUtilTest {

	@ClassRule
	@Rule
	public static final LiferayUnitTestRule liferayUnitTestRule =
		LiferayUnitTestRule.INSTANCE;

	@BeforeClass
	public static void setUpClass() {
		JSONFactoryUtil jsonFactoryUtil = new JSONFactoryUtil();

		jsonFactoryUtil.setJSONFactory(new JSONFactoryImpl());
	}

	@Test
	public void testCollectEditableItemsSkipsFilledTarget() throws Exception {
		JSONObject storedJSONObject = JSONFactoryUtil.createJSONObject(
			"{\"body\":{\"en_US\":\"<p>Hi</p>\",\"fa_IR\":\"<p>سلام</p>\"}}");

		Map<String, String> items = LayoutAiTranslateUtil.collectEditableItems(
			7L, _HTML, storedJSONObject, JSONFactoryUtil.createJSONObject(),
			"en_US", "fa_IR");

		Assert.assertFalse(items.containsKey("f:7:body"));
	}

	@Test
	public void testCollectEditableItemsSkipsMappedAndImage() throws Exception {
		JSONObject storedJSONObject = JSONFactoryUtil.createJSONObject(
			"{\"title\":{\"en_US\":\"Hello\",\"fieldId\":\"x\"}," +
				"\"img\":{\"en_US\":\"a.png\"}," +
					"\"body\":{\"en_US\":\"<p>Hi</p>\"}}");

		Map<String, String> items = LayoutAiTranslateUtil.collectEditableItems(
			7L, _HTML, storedJSONObject, JSONFactoryUtil.createJSONObject(),
			"en_US", "fa_IR");

		// title is mapped, img is an image, cta has no source text anywhere

		Assert.assertEquals(
			Collections.singletonMap("f:7:body", "<p>Hi</p>"), items);
	}

	@Test
	public void testCollectEditableItemsUsesFragmentDefault() throws Exception {
		JSONObject defaultsJSONObject = JSONFactoryUtil.createJSONObject(
			"{\"cta\":{\"defaultValue\":\"Go\",\"config\":{}}}");

		Map<String, String> items = LayoutAiTranslateUtil.collectEditableItems(
			7L, _HTML, null, defaultsJSONObject, "en_US", "fa_IR");

		Assert.assertEquals("Go", items.get("f:7:cta"));
	}

	@Test
	public void testCollectLocalizedItemOnlyWhenTargetBlank() {
		Map<String, String> items = new HashMap<>();

		Map<Locale, String> map = new HashMap<>();

		map.put(LocaleUtil.US, "About");

		LayoutAiTranslateUtil.collectLocalizedItem(
			items, "s:name", map, LocaleUtil.US, _FA_IR);

		Assert.assertEquals("About", items.get("s:name"));

		map.put(_FA_IR, "درباره");

		items.clear();

		LayoutAiTranslateUtil.collectLocalizedItem(
			items, "s:name", map, LocaleUtil.US, _FA_IR);

		Assert.assertTrue(items.isEmpty());
	}

	@Test
	public void testFilterAppliedItemsKeepsOnlyValidItems() throws Exception {
		Set<String> issuedKeys = new HashSet<>(
			Arrays.asList(
				"f:7:body", "f:7:cta", "f:7:head", "s:description", "s:name",
				"s:title"));

		Map<String, String> missingItems = new HashMap<>();

		missingItems.put("f:7:body", "<p>Hi</p>");
		missingItems.put("f:7:cta", "Go");
		missingItems.put("f:7:head", "<b>Hi</b>");
		missingItems.put("s:description", "Desc");
		missingItems.put("s:name", "About");

		JSONObject itemsJSONObject = JSONFactoryUtil.createJSONObject(
			StringBundler.concat(
				"{\"f:7:body\":\"سلام\",\"f:7:cta\":{\"a\":1},",
				"\"f:7:head\":\"<b>سلام</b>\",\"s:bogus\":\"x\",",
				"\"s:description\":\"  \",\"s:name\":\"درباره\",",
				"\"s:title\":\"عنوان\"}"));

		// body drops markup, cta is not a string, bogus was never issued,
		// description is blank, title is no longer missing

		Map<String, String> expected = new HashMap<>();

		expected.put("f:7:head", "<b>سلام</b>");
		expected.put("s:name", "درباره");

		Assert.assertEquals(
			expected,
			LayoutAiTranslateUtil.filterAppliedItems(
				issuedKeys, missingItems, itemsJSONObject));
	}

	@Test
	public void testGetEditableTypesFindsEditableInFreeMarkerTag() {
		Map<String, String> types = LayoutAiTranslateUtil.getEditableTypes(
			StringBundler.concat(
				"<${configuration.headingLevel} class=\"component-heading\" ",
				"data-lfr-editable-id=\"element-text\" ",
				"data-lfr-editable-type=\"text\">Heading Example",
				"</${configuration.headingLevel}>"));

		Assert.assertEquals("text", types.get("element-text"));
	}

	@Test
	public void testGetEditableTypesReadsBothSyntaxes() {
		Map<String, String> types = LayoutAiTranslateUtil.getEditableTypes(
			_HTML);

		Assert.assertEquals("text", types.get("title"));
		Assert.assertEquals("image", types.get("img"));
		Assert.assertEquals("link", types.get("cta"));
	}

	@Test
	public void testParseEditableKeyKeepsColonsInId() {
		Assert.assertArrayEquals(
			new String[] {"12", "a:b"},
			LayoutAiTranslateUtil.parseEditableKey("f:12:a:b"));
		Assert.assertNull(LayoutAiTranslateUtil.parseEditableKey("s:name"));
	}

	@Test
	public void testPutEditableValueCreatesEntryFromDefault() throws Exception {
		JSONObject storedJSONObject = JSONFactoryUtil.createJSONObject();
		JSONObject defaultsJSONObject = JSONFactoryUtil.createJSONObject(
			"{\"cta\":{\"defaultValue\":\"Go\",\"config\":{\"href\":\"/x\"}}}");

		Assert.assertTrue(
			LayoutAiTranslateUtil.putEditableValue(
				storedJSONObject, defaultsJSONObject, "cta", "fa_IR", "برو"));

		JSONObject ctaJSONObject = storedJSONObject.getJSONObject("cta");

		Assert.assertEquals("برو", ctaJSONObject.getString("fa_IR"));
		Assert.assertEquals(
			"/x",
			ctaJSONObject.getJSONObject(
				"config"
			).getString(
				"href"
			));
		Assert.assertEquals("Go", ctaJSONObject.getString("defaultValue"));
	}

	@Test
	public void testPutEditableValueTargetFilledReturnsFalse()
		throws Exception {

		JSONObject storedJSONObject = JSONFactoryUtil.createJSONObject(
			"{\"body\":{\"fa_IR\":\"دستی\"}}");

		Assert.assertFalse(
			LayoutAiTranslateUtil.putEditableValue(
				storedJSONObject, JSONFactoryUtil.createJSONObject(), "body",
				"fa_IR", "ماشینی"));
		Assert.assertEquals(
			"دستی",
			storedJSONObject.getJSONObject(
				"body"
			).getString(
				"fa_IR"
			));
	}

	@Test
	public void testSameTagSkeletonAcceptsTranslatedText() {
		Assert.assertTrue(
			LayoutAiTranslateUtil.sameTagSkeleton(
				"<p>Welcome <strong>home</strong></p>",
				"<p>خوش آمدید <strong>خانه</strong></p>"));
	}

	@Test
	public void testSameTagSkeletonAllowsTranslatedAltAndTitle() {
		Assert.assertTrue(
			LayoutAiTranslateUtil.sameTagSkeleton(
				"<img alt=\"cat\" src=\"a.png\" title=\"Cat\">",
				"<img alt=\"گربه\" src=\"a.png\" title=\"گربه\">"));
	}

	@Test
	public void testSameTagSkeletonRejectsAddedAttribute() {
		Assert.assertFalse(
			LayoutAiTranslateUtil.sameTagSkeleton(
				"<p>Hi</p>", "<p onmouseover=\"alert(1)\">سلام</p>"));
	}

	@Test
	public void testSameTagSkeletonRejectsChangedHref() {
		Assert.assertFalse(
			LayoutAiTranslateUtil.sameTagSkeleton(
				"<a href=\"/about\">About</a>",
				"<a href=\"javascript:alert(1)\">درباره</a>"));
	}

	@Test
	public void testSameTagSkeletonRejectsDroppedTag() {
		Assert.assertFalse(
			LayoutAiTranslateUtil.sameTagSkeleton(
				"<p>Welcome <strong>home</strong></p>",
				"<p>خوش آمدید خانه</p>"));
	}

	private static final Locale _FA_IR = new Locale("fa", "IR");

	private static final String _HTML = StringBundler.concat(
		"<div><lfr-editable id=\"title\" type=\"text\">Hello</lfr-editable>",
		"<lfr-editable id=\"body\" type=\"rich-text\"><p>Hi</p>",
		"</lfr-editable><lfr-editable id=\"img\" type=\"image\">",
		"<img src=\"a.png\"></lfr-editable><div data-lfr-editable-id=\"cta\" ",
		"data-lfr-editable-type=\"link\">Go</div></div>");

}