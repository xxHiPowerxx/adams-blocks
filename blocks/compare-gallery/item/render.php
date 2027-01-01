<?php
/**
 * Server-side render for adams/compare-gallery-item: one thumbnail tile. The lightbox reads the pictures from the
 * tile's data-cg JSON, and only the thumbnail is loaded with the page.
 *
 * @package AdamsBlocks
 */

use AdamsBlocks\Compare_Gallery;

defined( 'ABSPATH' ) || exit;

$tier  = isset( $block->context['adams/compareGalleryTier'] ) ? (string) $block->context['adams/compareGalleryTier'] : 'featured';
$badge = isset( $block->context['adams/compareGalleryBadge'] ) ? trim( (string) $block->context['adams/compareGalleryBadge'] ) : '';
$added = 'added' === $tier;
$title = isset( $attributes['title'] ) ? trim( (string) $attributes['title'] ) : '';
$alt   = isset( $attributes['alt'] ) ? trim( (string) $attributes['alt'] ) : '';
$thumb = Compare_Gallery::image( $attributes['thumb'] ?? null );

if ( ! $thumb ) :
	return;
endif;

$pick = static function ( $key, $size = 'full' ) use ( $attributes ) {
	return Compare_Gallery::image( $attributes[ $key ] ?? null, $size );
};

if ( $added ) :
	$data = [
		'kind'  => 'added',
		'title' => $title,
		'alt'   => $alt,
		'image' => $pick( 'full' ) ?: $thumb,
	];
else :
	$data = [
		'kind'    => 'compare',
		'title'   => $title,
		'alt'     => $alt,
		'compare' => [
			'before' => $pick( 'beforeCompare' ),
			'after'  => $pick( 'afterCompare' ),
		],
		'full'    => [
			'before' => $pick( 'beforeFull' ),
			'after'  => $pick( 'afterFull' ),
		],
		'phone'   => [
			'compare' => [
				'before' => $pick( 'phoneBeforeCompare' ),
				'after'  => $pick( 'phoneAfterCompare' ),
			],
			'full'    => [
				'before' => $pick( 'phoneBeforeFull' ),
				'after'  => $pick( 'phoneAfterFull' ),
			],
		],
	];
	if ( ! $data['compare']['before'] || ! $data['compare']['after'] ) :
		// Not a usable pair: fall back to a single picture rather than a broken slider.
		$data = [
			'kind'  => 'added',
			'title' => $title,
			'alt'   => $alt,
			'image' => $pick( 'afterFull' ) ?: ( $pick( 'afterCompare' ) ?: $thumb ),
		];
	endif;
endif;

$label = '' !== $title ? $title : $alt;
$ratio = $thumb['w'] && $thumb['h'] ? $thumb['w'] . ' / ' . $thumb['h'] : '8 / 5';

ob_start();
?>
<li class="cg-item">
	<button type="button" class="cg-tile" aria-haspopup="dialog" data-cg="<?php echo esc_attr( wp_json_encode( $data ) ); ?>">
		<span class="cg-thumb" style="aspect-ratio: <?php echo esc_attr( $ratio ); ?>">
			<img src="<?php echo esc_url( $thumb['src'] ); ?>" alt="<?php echo esc_attr( $alt ); ?>"<?php echo $thumb['w'] ? ' width="' . (int) $thumb['w'] . '" height="' . (int) $thumb['h'] . '"' : ''; ?> loading="lazy" decoding="async">
			<?php if ( '' !== $badge ) : ?>
				<span class="cg-badge<?php echo $added ? ' is-new' : ''; ?>"><?php echo esc_html( $badge ); ?></span>
			<?php endif; ?>
		</span>
		<?php if ( '' !== $title ) : ?>
			<span class="cg-title"><?php echo esc_html( $title ); ?></span>
		<?php endif; ?>
		<span class="cg-sr"><?php echo esc_html( sprintf( /* translators: %s: item title */ __( 'Open %s larger', 'adams-blocks' ), $label ) ); ?></span>
	</button>
</li>
<?php
echo ob_get_clean(); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
