<?php
/**
 * Server-side render for adams/hero-video.
 *
 * WP 6.1+ "render" block.json field — these variables are injected by WordPress:
 *   $attributes  (array)    — block attributes
 *   $content     (string)   — rendered InnerBlocks HTML
 *   $block       (WP_Block) — block instance
 *
 * @package AdamsBlocks
 */

use AdamsBlocks\Assets;

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) :
	exit;
endif;

// ── YouTube video ID extraction ──────────────────────────────────────────────

$youtube_url = isset( $attributes['youtubeUrl'] ) ? (string) $attributes['youtubeUrl'] : '';
$video_id    = '';

if ( $youtube_url ) :
	// Handles: watch?v=, youtu.be/, /embed/, /shorts/
	if ( preg_match(
		'/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_\-]{11})/',
		$youtube_url,
		$yt_matches
	) ) :
		$video_id = $yt_matches[1];
	endif;
endif;

// ── Attributes ───────────────────────────────────────────────────────────────

$fallback_image_url = isset( $attributes['fallbackImageUrl'] ) ? (string) $attributes['fallbackImageUrl'] : '';
$fallback_image_alt = isset( $attributes['fallbackImageAlt'] ) ? (string) $attributes['fallbackImageAlt'] : '';
$overlay_color      = isset( $attributes['overlayColor'] )     ? (string) $attributes['overlayColor']     : '#000000';
$overlay_opacity    = isset( $attributes['overlayOpacity'] )   ? (float)  $attributes['overlayOpacity']   : 40;
$min_height         = isset( $attributes['minHeight'] )        ? (string) $attributes['minHeight']        : '60vh';
$align_vertical     = isset( $attributes['contentAlignVertical'] )   ? (string) $attributes['contentAlignVertical']   : 'center';
$align_horizontal   = isset( $attributes['contentAlignHorizontal'] ) ? (string) $attributes['contentAlignHorizontal'] : 'center';

// Bail if there is nothing to render.
if ( ! $video_id && ! $fallback_image_url ) :
	return;
endif;

// ── Sanitise alignment values to only valid flex keywords ────────────────────

$allowed_flex = [ 'flex-start', 'center', 'flex-end' ];
$align_vertical   = in_array( $align_vertical,   $allowed_flex, true ) ? $align_vertical   : 'center';
$align_horizontal = in_array( $align_horizontal, $allowed_flex, true ) ? $align_horizontal : 'center';

// ── Extract timestamp from URL (t= → start= in embed) ───────────────────────
// Handles plain seconds (t=1246) and h/m/s notation (t=1h20m46s).

$start_time = 0;
if ( $youtube_url && preg_match( '/[?&]t=([0-9hms]+)/', $youtube_url, $t_matches ) ) :
	$t_val = $t_matches[1];
	if ( ctype_digit( $t_val ) ) :
		$start_time = (int) $t_val;
	else :
		$h = 0; $m = 0; $s = 0;
		if ( preg_match( '/(\d+)h/', $t_val, $hm ) ) : $h = (int) $hm[1]; endif;
		if ( preg_match( '/(\d+)m/', $t_val, $mm ) ) : $m = (int) $mm[1]; endif;
		if ( preg_match( '/(\d+)s?$/', $t_val, $sm ) ) : $s = (int) $sm[1]; endif;
		$start_time = $h * 3600 + $m * 60 + $s;
	endif;
endif;

// ── Build embed URL ──────────────────────────────────────────────────────────

$embed_url = '';
if ( $video_id ) :
	$embed_params = [
		// Off in the markup on purpose: without JavaScript there is no pause
		// control, so the video must not start by itself. The frontend script
		// starts playback (WCAG 2.2.2).
		'autoplay'        => 0,
		'mute'            => 1,
		'loop'            => 1,
		'playlist'        => rawurlencode( $video_id ),
		'controls'        => 0,
		'showinfo'        => 0,
		'rel'             => 0,
		'modestbranding'  => 1,
		'playsinline'     => 1,
		'enablejsapi'     => 1,
	];
	if ( $start_time > 0 ) :
		$embed_params['start'] = $start_time;
	endif;
	$embed_url = add_query_arg(
		$embed_params,
		'https://www.youtube-nocookie.com/embed/' . rawurlencode( $video_id )
	);
endif;

// ── Enqueue frontend assets (only on pages that use this block) ──────────────

wp_enqueue_style(
	'adams-hero-video',
	ADAMS_BLOCKS_URI . 'public/css/hero-video.css',
	[],
	Assets::cache_bust_version( ADAMS_BLOCKS_PATH . 'public/css/hero-video.css' )
);

wp_enqueue_script(
	'adams-hero-video',
	ADAMS_BLOCKS_URI . 'public/js/hero-video.js',
	[],
	Assets::cache_bust_version( ADAMS_BLOCKS_PATH . 'public/js/hero-video.js' ),
	true  // in_footer
);

// ── Play / pause control ─────────────────────────────────────────────────────
// Rendered hidden. The frontend script reveals it only once the video iframe has
// actually loaded, so it never appears for a consent-blocked or missing video.

$toggle_html = '';
if ( $embed_url ) :
	$label_pause = __( 'Pause background video', 'adams-blocks' );
	$label_play  = __( 'Play background video', 'adams-blocks' );
	ob_start();
	?>
	<button
		type="button"
		class="adams-hero-video__toggle jsHeroVideoToggle"
		aria-label="<?php echo esc_attr( $label_pause ); ?>"
		data-label-pause="<?php echo esc_attr( $label_pause ); ?>"
		data-label-play="<?php echo esc_attr( $label_play ); ?>"
		hidden
	>
		<svg class="adams-hero-video__icon adams-hero-video__icon-pause" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>
		<svg class="adams-hero-video__icon adams-hero-video__icon-play" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>
	</button>
	<?php
	$toggle_html = ob_get_clean();
endif;

// ── Block wrapper attributes (merges anchor, className, align support) ────────

$wrapper_attrs = get_block_wrapper_attributes( [
	'class' => 'adams-hero-video jsHeroVideo',
	'style' => implode( ';', [
		'min-height:' . esc_attr( $min_height ),
		'display:flex',
		'align-items:' . esc_attr( $align_vertical ),
		'justify-content:' . esc_attr( $align_horizontal ),
	] ),
] );

// ── Render ───────────────────────────────────────────────────────────────────
?>
<div <?php echo $wrapper_attrs; ?>>

	<div class="adams-hero-video__video-wrap" aria-hidden="true">
		<?php if ( $fallback_image_url ) : ?>
			<img
				class="adams-hero-video__fallback"
				src="<?php echo esc_url( $fallback_image_url ); ?>"
				alt="<?php echo esc_attr( $fallback_image_alt ); ?>"
				aria-hidden="true"
				loading="eager"
				decoding="async"
			/>
		<?php endif; ?>
		<?php if ( $embed_url ) : ?>
			<iframe
				class="adams-hero-video__iframe jsHeroVideoIframe"
				src="<?php echo esc_url( $embed_url ); ?>"
				data-video-id="<?php echo esc_attr( $video_id ); ?>"
				allow="autoplay; encrypted-media"
				allowfullscreen
				frameborder="0"
				tabindex="-1"
				title="<?php esc_attr_e( 'Background video', 'adams-blocks' ); ?>"
			></iframe>
			<?php endif; ?>
	</div>

	<span
		class="adams-hero-video__overlay"
		style="background-color:<?php echo esc_attr( $overlay_color ); ?>;opacity:<?php echo esc_attr( $overlay_opacity / 100 ); ?>"
		aria-hidden="true"
	></span>

	<?php echo $toggle_html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Built above with escaped values. ?>

	<div class="adams-hero-video__content">
		<?php echo $content; ?>
	</div>

</div>
