<?php
/**
 * Hero Video block registration.
 *
 * Registers the adams/hero-video block using block.json metadata.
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
 * Hero_Video_Block class.
 *
 * Registers the adams/hero-video Gutenberg block.
 */
class Hero_Video_Block {

	/**
	 * Constructor.
	 */
	public function __construct() {
		add_action( 'init', [ $this, 'register_block' ] );
	}

	/**
	 * Register the block from its block.json metadata.
	 *
	 * @return void
	 */
	public function register_block() {
		register_block_type( ADAMS_BLOCKS_PATH . 'blocks/hero-video' );
	}
}
