<?php
/**
 * Registers the compare gallery blocks (adams/compare-gallery and adams/compare-gallery-item) and their assets.
 *
 * Asset handles are registered here with a filemtime version through Assets::cache_bust_version(), rather than
 * through block.json "file:" assets, so every asset is cache-busted the same way as the rest of the plugin.
 *
 * @package AdamsBlocks
 */

namespace AdamsBlocks;

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) :
	exit;
endif;

/**
 * Class Compare_Gallery
 */
class Compare_Gallery {

	public const STYLE  = 'adams-compare-gallery';
	public const VIEW   = 'adams-compare-gallery-view';
	public const EDITOR = 'adams-compare-gallery-editor';

	/**
	 * Register hooks. Called once from the plugin bootstrap.
	 *
	 * @return void
	 */
	public static function init() {
		add_action( 'init', [ __CLASS__, 'register' ] );
	}

	/**
	 * Cache-bust version for a file.
	 *
	 * @param  string $file Absolute path.
	 * @return string
	 */
	public static function cache_bust( $file ) {
		return Assets::cache_bust_version( $file );
	}

	/**
	 * Register the assets and both blocks.
	 *
	 * @return void
	 *
	 * @hooked - action - init
	 */
	public static function register() {
		// Never register twice: if another plugin or theme already provides either block, stand down.
		$registry = \WP_Block_Type_Registry::get_instance();
		if ( $registry->is_registered( 'adams/compare-gallery' ) || $registry->is_registered( 'adams/compare-gallery-item' ) ) :
			return;
		endif;

		$dir = __DIR__;
		$uri = ADAMS_BLOCKS_URI . 'blocks/compare-gallery/';

		wp_register_style( self::STYLE, $uri . 'style.css', [], self::cache_bust( $dir . '/style.css' ) );
		wp_register_style( self::EDITOR, $uri . 'editor.css', [], self::cache_bust( $dir . '/editor.css' ) );
		wp_register_script( self::VIEW, $uri . 'view.js', [], self::cache_bust( $dir . '/view.js' ), true );
		wp_register_script(
			self::EDITOR,
			$uri . 'editor.js',
			[ 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-i18n' ],
			self::cache_bust( $dir . '/editor.js' ),
			true
		);

		register_block_type( $dir );
		register_block_type( $dir . '/item' );
	}

	/**
	 * Enqueue the lightbox script and style by hand (for a page that opens the lightbox without the block, such as the
	 * before and after slider on a work item).
	 *
	 * @return void
	 */
	public static function enqueue_lightbox() {
		wp_enqueue_style( self::STYLE );
		wp_enqueue_script( self::VIEW );
	}

	/**
	 * Resolve a stored picture ({ id, url }) to { src, w, h }, or null when empty.
	 *
	 * @param  mixed  $pic  Attribute value.
	 * @param  string $size Image size name.
	 * @return array|null
	 */
	public static function image( $pic, $size = 'full' ) {
		if ( ! is_array( $pic ) ) :
			return null;
		endif;
		$id  = isset( $pic['id'] ) ? (int) $pic['id'] : 0;
		$url = isset( $pic['url'] ) ? (string) $pic['url'] : '';
		if ( $id ) :
			$src = wp_get_attachment_image_src( $id, $size );
			if ( $src ) :
				return [
					'src' => $src[0],
					'w'   => (int) $src[1],
					'h'   => (int) $src[2],
				];
			endif;
		endif;
		if ( '' === $url ) :
			return null;
		endif;
		return [
			'src' => esc_url_raw( $url ),
			'w'   => isset( $pic['w'] ) ? (int) $pic['w'] : 0,
			'h'   => isset( $pic['h'] ) ? (int) $pic['h'] : 0,
		];
	}
}
