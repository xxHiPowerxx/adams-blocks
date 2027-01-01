<?php
/**
 * Editor script asset manifest for adams/hero-video.
 *
 * WordPress reads this file automatically when registering the block's
 * editorScript (declared as "file:./editor.js" in block.json).
 *
 * @package AdamsBlocks
 */

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) :
	exit;
endif;

return [
	'dependencies' => [
		'wp-blocks',
		'wp-block-editor',
		'wp-components',
		'wp-element',
		'wp-i18n',
	],
	'version' => '1.1.0',
];
