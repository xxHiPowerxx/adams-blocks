/**
 * Adams Hero Video — Editor Block
 *
 * Registers adams/hero-video in the Gutenberg block editor.
 * No build step — uses WP globals directly (wp.blocks, wp.element, etc.).
 *
 * @package AdamsBlocks
 * @since   1.0.0
 */
( function () {
	'use strict';

	var el                = wp.element.createElement;
	var Fragment          = wp.element.Fragment;
	var __                = wp.i18n.__;
	var registerBlockType = wp.blocks.registerBlockType;
	var useBlockProps     = wp.blockEditor.useBlockProps;
	var InnerBlocks       = wp.blockEditor.InnerBlocks;
	var InspectorControls = wp.blockEditor.InspectorControls;
	var MediaUpload       = wp.blockEditor.MediaUpload;
	var MediaUploadCheck  = wp.blockEditor.MediaUploadCheck;
	var PanelBody         = wp.components.PanelBody;
	var TextControl       = wp.components.TextControl;
	var RangeControl      = wp.components.RangeControl;
	var ColorPicker       = wp.components.ColorPicker;
	var SelectControl     = wp.components.SelectControl;
	var Button            = wp.components.Button;

	/**
	 * Extract YouTube video ID from various URL formats.
	 *
	 * Handles: youtube.com/watch?v=, youtu.be/, /embed/, /shorts/
	 *
	 * @param {string} url
	 * @return {string|null}
	 */
	function extractVideoId( url ) {
		if ( ! url ) {
			return null;
		}
		var match = url.match(
			/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
		);
		return match ? match[ 1 ] : null;
	}

	registerBlockType( 'adams/hero-video', {

		edit: function ( props ) {
			var attributes    = props.attributes;
			var setAttributes = props.setAttributes;
			var videoId       = extractVideoId( attributes.youtubeUrl );

			// Map stored alignment values to CSS flex values.
			var verticalCss = {
				'flex-start': 'flex-start',
				'center':     'center',
				'flex-end':   'flex-end',
			};
			var horizontalCss = {
				'flex-start': 'flex-start',
				'center':     'center',
				'flex-end':   'flex-end',
			};

			var blockProps = useBlockProps( {
				className: 'adams-hero-video-editor',
				style: {
					minHeight:       attributes.minHeight || '60vh',
					display:         'flex',
					alignItems:      verticalCss[ attributes.contentAlignVertical ]   || 'center',
					justifyContent:  horizontalCss[ attributes.contentAlignHorizontal ] || 'center',
					position:        'relative',
					overflow:        'hidden',
					backgroundImage: attributes.fallbackImageUrl
						? 'url(' + attributes.fallbackImageUrl + ')'
						: 'none',
					backgroundSize:     'cover',
					backgroundPosition: 'center center',
				},
			} );

			// Overlay layer.
			var overlayEl = el( 'span', {
				className: 'adams-hero-video-editor__overlay',
				style: {
					position:      'absolute',
					inset:         '0',
					backgroundColor: attributes.overlayColor || '#000000',
					opacity:       ( attributes.overlayOpacity || 0 ) / 100,
					pointerEvents: 'none',
					zIndex:        1,
				},
				'aria-hidden': 'true',
			} );

			// "YouTube Video Background" badge.
			var badgeText  = videoId
				? __( 'YouTube Video Background', 'adams-blocks' )
				: __( '⚠ No YouTube URL set', 'adams-blocks' );
			var badgeColor = videoId ? '#3C3B6E' : '#d63638';
			var badgeEl    = el( 'div', {
				className: 'adams-hero-video-editor__badge',
				style: {
					position:        'absolute',
					top:             '0.75em',
					left:            '0.75em',
					backgroundColor: badgeColor,
					color:           '#fff',
					padding:         '0.25em 0.75em',
					borderRadius:    '0.1875em',
					fontSize:        '0.75em',
					fontWeight:      '600',
					lineHeight:      '1.6',
					zIndex:          3,
					pointerEvents:   'none',
				},
			}, badgeText );

			// Inner blocks content area.
			var contentEl = el(
				'div',
				{
					className: 'adams-hero-video-editor__content',
					style: {
						position: 'relative',
						zIndex:   2,
						width:    '100%',
					},
				},
				el( InnerBlocks, {
					templateLock: false,
					template: [
						[
							'core/heading',
							{
								level:       2,
								placeholder: __( 'Hero heading…', 'adams-blocks' ),
							},
						],
						[
							'core/paragraph',
							{
								placeholder: __( 'Add a description or call to action…', 'adams-blocks' ),
							},
						],
					],
				} )
			);

			// Inspector sidebar.
			var inspectorEl = el(
				InspectorControls,
				null,

				// ── Video panel ──────────────────────────────────────────
				el( PanelBody, {
					title:       __( 'Video', 'adams-blocks' ),
					initialOpen: true,
				},
					el( TextControl, {
						label:       __( 'YouTube URL', 'adams-blocks' ),
						value:       attributes.youtubeUrl,
						placeholder: 'https://www.youtube.com/watch?v=…',
						help:        __( 'Accepts watch, youtu.be, /embed/, or /shorts/ URLs. Video autoplays muted on desktop.', 'adams-blocks' ),
						onChange: function ( value ) {
							setAttributes( { youtubeUrl: value } );
						},
					} ),
					videoId
						? el( 'p', { style: { color: '#2271b1', fontSize: '0.8125em', margin: '0' } },
								__( 'Video ID: ', 'adams-blocks' ) + videoId
							)
						: ( attributes.youtubeUrl
								? el( 'p', { style: { color: '#d63638', fontSize: '0.8125em', margin: '0' } },
										__( 'Could not extract a video ID from this URL.', 'adams-blocks' )
									)
								: null
							)
				),

				// ── Fallback image panel ─────────────────────────────────
				el( PanelBody, {
					title:       __( 'Fallback Image', 'adams-blocks' ),
					initialOpen: true,
				},
					el( 'p', { style: { fontSize: '0.8125em', color: '#757575', marginTop: 0 } },
						__( 'Shown on mobile and while the video loads.', 'adams-blocks' )
					),
					el( MediaUploadCheck, null,
						el( MediaUpload, {
							onSelect: function ( media ) {
								setAttributes( {
									fallbackImageUrl: media.url,
									fallbackImageId:  media.id,
									fallbackImageAlt: media.alt || '',
								} );
							},
							allowedTypes: [ 'image' ],
							value: attributes.fallbackImageId,
							render: function ( obj ) {
								return el( Fragment, null,
									attributes.fallbackImageUrl
										? el( Fragment, null,
												el( 'img', {
													src:   attributes.fallbackImageUrl,
													alt:   attributes.fallbackImageAlt,
													style: { maxWidth: '100%', height: 'auto', display: 'block', marginBottom: '0.5em' },
												} ),
												el( Button, {
													onClick:      obj.open,
													variant:      'secondary',
													style:        { marginRight: '0.5em' },
												}, __( 'Replace', 'adams-blocks' ) ),
												el( Button, {
													onClick: function () {
														setAttributes( { fallbackImageUrl: '', fallbackImageId: 0, fallbackImageAlt: '' } );
													},
													variant:       'secondary',
													isDestructive: true,
												}, __( 'Remove', 'adams-blocks' ) )
											)
										: el( Button, {
												onClick:  obj.open,
												variant:  'primary',
											}, __( 'Select Fallback Image', 'adams-blocks' ) )
								);
							},
						} )
					)
				),

				// ── Overlay panel ────────────────────────────────────────
				el( PanelBody, {
					title:       __( 'Overlay', 'adams-blocks' ),
					initialOpen: false,
				},
					el( ColorPicker, {
						color: attributes.overlayColor,
						// onChange signature changed in WP 6.1 — handle both string and object.
						onChange: function ( color ) {
							var hex = typeof color === 'string' ? color : ( color && color.hex ? color.hex : '#000000' );
							setAttributes( { overlayColor: hex } );
						},
						onChangeComplete: function ( color ) {
							var hex = typeof color === 'string' ? color : ( color && color.hex ? color.hex : '#000000' );
							setAttributes( { overlayColor: hex } );
						},
						disableAlpha: true,
					} ),
					el( RangeControl, {
						label:    __( 'Opacity (%)', 'adams-blocks' ),
						value:    attributes.overlayOpacity,
						min:      0,
						max:      100,
						step:     5,
						onChange: function ( value ) {
							setAttributes( { overlayOpacity: value } );
						},
					} )
				),

				// ── Layout panel ─────────────────────────────────────────
				el( PanelBody, {
					title:       __( 'Layout', 'adams-blocks' ),
					initialOpen: false,
				},
					el( TextControl, {
						label:    __( 'Minimum Height', 'adams-blocks' ),
						value:    attributes.minHeight,
						help:     __( 'Any CSS value — e.g. 60vh, 560px, 25em', 'adams-blocks' ),
						onChange: function ( value ) {
							setAttributes( { minHeight: value } );
						},
					} ),
					el( SelectControl, {
						label:    __( 'Vertical Alignment', 'adams-blocks' ),
						value:    attributes.contentAlignVertical,
						options:  [
							{ label: __( 'Top',    'adams-blocks' ), value: 'flex-start' },
							{ label: __( 'Center', 'adams-blocks' ), value: 'center'     },
							{ label: __( 'Bottom', 'adams-blocks' ), value: 'flex-end'   },
						],
						onChange: function ( value ) {
							setAttributes( { contentAlignVertical: value } );
						},
					} ),
					el( SelectControl, {
						label:    __( 'Horizontal Alignment', 'adams-blocks' ),
						value:    attributes.contentAlignHorizontal,
						options:  [
							{ label: __( 'Left',   'adams-blocks' ), value: 'flex-start' },
							{ label: __( 'Center', 'adams-blocks' ), value: 'center'     },
							{ label: __( 'Right',  'adams-blocks' ), value: 'flex-end'   },
						],
						onChange: function ( value ) {
							setAttributes( { contentAlignHorizontal: value } );
						},
					} )
				)
			);

			return el(
				Fragment,
				null,
				inspectorEl,
				el( 'div', blockProps, overlayEl, badgeEl, contentEl )
			);
		},

		/**
		 * Dynamic block — PHP renders the frontend.
		 * Save only the inner blocks content so it round-trips through the database.
		 */
		save: function () {
			return el( InnerBlocks.Content, null );
		},
	} );
} )();
