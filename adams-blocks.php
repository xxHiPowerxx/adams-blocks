<?php
/**
 * Plugin Name: Adams Blocks
 * Plugin URI:  https://github.com/xxHiPowerxx
 * Description: Custom Gutenberg blocks for use across projects. Currently includes: Hero Video (YouTube background hero with overlay and inner content) and Compare Gallery (before and after thumbnails that open in a lightbox).
 * Version:     1.2.0
 * Author:      Ricky Adams
 * Author URI:  https://rickyradams.com
 * License:     GPL-2.0+
 * License URI: http://www.gnu.org/licenses/gpl-2.0.txt
 * Text Domain: adams-blocks
 * Domain Path: /languages
 *
 * @package AdamsBlocks
 */

namespace AdamsBlocks;

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) :
	die;
endif;

// Define plugin constants.
define( 'ADAMS_BLOCKS_VERSION',  '1.2.0' );
define( 'ADAMS_BLOCKS_PATH',     plugin_dir_path( __FILE__ ) );
define( 'ADAMS_BLOCKS_URI',      plugin_dir_url( __FILE__ ) );
define( 'ADAMS_BLOCKS_BASENAME', plugin_basename( __FILE__ ) );

/**
 * Load utilities.
 */
require_once ADAMS_BLOCKS_PATH . 'utilities/class-assets.php';

/**
 * Load blocks.
 */
require_once ADAMS_BLOCKS_PATH . 'includes/class-hero-video-block.php';
require_once ADAMS_BLOCKS_PATH . 'blocks/compare-gallery/register.php';

/**
 * Bootstrap the plugin.
 */
function init() {
	new Hero_Video_Block();
	Compare_Gallery::init();
}
add_action( 'plugins_loaded', __NAMESPACE__ . '\\init' );
