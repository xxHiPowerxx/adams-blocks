<?php
/**
 * Server-side render for adams/compare-gallery: a heading and a list of tiles (the inner items).
 *
 * @package AdamsBlocks
 */

defined( 'ABSPATH' ) || exit;

$tier    = isset( $attributes['tier'] ) && in_array( $attributes['tier'], [ 'featured', 'grid', 'added' ], true ) ? $attributes['tier'] : 'featured';
$heading = isset( $attributes['heading'] ) ? trim( (string) $attributes['heading'] ) : '';
$level   = isset( $attributes['headingLevel'] ) ? max( 2, min( 4, (int) $attributes['headingLevel'] ) ) : 2;

if ( '' === trim( (string) $content ) ) :
	return;
endif;

$wrapper = get_block_wrapper_attributes( [ 'class' => 'cg cg-' . $tier ] );

ob_start();
?>
<section <?php echo $wrapper; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
	<?php if ( '' !== $heading ) : ?>
		<h<?php echo (int) $level; ?> class="cg-heading"><?php echo wp_kses( $heading, [ 'br' => [], 'em' => [], 'strong' => [] ] ); ?></h<?php echo (int) $level; ?>>
	<?php endif; ?>
	<ul class="cg-list">
		<?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
	</ul>
</section>
<?php
echo ob_get_clean(); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
