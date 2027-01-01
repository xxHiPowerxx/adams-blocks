<?php
/**
 * Asset utilities.
 *
 * @package AdamsBlocks
 * @since   1.0.0
 */

namespace AdamsBlocks;

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) :
	exit;
endif;

/**
 * Assets utility class.
 *
 * Provides shared helpers for enqueueing assets across the plugin.
 * Use Assets::cache_bust_version() as the standard version argument
 * in all wp_enqueue_style() and wp_enqueue_script() calls.
 */
class Assets {

	/**
	 * Cache-bust version string for an asset file.
	 *
	 * Appends the file's last-modified timestamp to ADAMS_BLOCKS_VERSION so
	 * that any save to disk immediately invalidates the browser cache —
	 * without requiring a plugin version bump.
	 *
	 * Falls back to ADAMS_BLOCKS_VERSION alone if the file cannot be found.
	 *
	 * @param  string $file Absolute filesystem path to the asset.
	 * @return string       Version string, e.g. "1.0.0.1711234567"
	 */
	public static function cache_bust_version( $file ) {
		return file_exists( $file )
			? ADAMS_BLOCKS_VERSION . '.' . strval( filemtime( $file ) )
			: ADAMS_BLOCKS_VERSION;
	}
}
