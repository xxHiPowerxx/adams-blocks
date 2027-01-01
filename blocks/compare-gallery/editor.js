/**
 * Compare gallery: editor for adams/compare-gallery and adams/compare-gallery-item. No build step, WP globals only.
 * The gallery holds a heading and item blocks (add, drag or use List View to reorder, delete). An item holds a title,
 * alt text and the pictures; its fields change with the gallery's tier (an "added" item needs only a thumbnail and one picture).
 */
( function () {
	'use strict';

	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var registerBlockType = wp.blocks.registerBlockType;
	var be = wp.blockEditor;
	var c = wp.components;
	var __ = wp.i18n.__;
	var TD = 'adams-blocks';

	function pick( media ) {
		var d = media.media_details || {};
		return { id: media.id, url: media.url, w: media.width || d.width || 0, h: media.height || d.height || 0 };
	}

	function picField( props, key, label, help ) {
		var value = props.attributes[ key ] || {};
		return el( 'div', { className: 'cg-editor-field', key: key },
			el( 'strong', null, label ),
			help ? el( 'p', { className: 'components-base-control__help' }, help ) : null,
			value.url ? el( 'img', { src: value.url, alt: '' } ) : null,
			el( be.MediaUploadCheck, null,
				el( be.MediaUpload, {
					allowedTypes: [ 'image' ],
					value: value.id,
					onSelect: function ( media ) {
						var next = {};
						next[ key ] = pick( media );
						props.setAttributes( next );
					},
					render: function ( o ) {
						return el( c.Button, { variant: 'secondary', onClick: o.open }, value.url ? __( 'Replace', TD ) : __( 'Choose picture', TD ) );
					}
				} )
			),
			value.url ? el( c.Button, { variant: 'link', isDestructive: true, onClick: function () {
				var next = {};
				next[ key ] = {};
				props.setAttributes( next );
			} }, __( 'Remove', TD ) ) : null
		);
	}

	registerBlockType( 'adams/compare-gallery', {
		edit: function ( props ) {
			var a = props.attributes;
			var blockProps = be.useBlockProps( { className: 'cg-editor' } );
			var tierLabel = { featured: __( 'Featured (large tiles)', TD ), grid: __( 'Grid (small tiles)', TD ), added: __( 'Added (no before)', TD ) };
			return el( Fragment, null,
				el( be.InspectorControls, null,
					el( c.PanelBody, { title: __( 'Gallery', TD ), initialOpen: true },
						el( c.SelectControl, {
							label: __( 'Tile size', TD ),
							value: a.tier,
							options: [ 'featured', 'grid', 'added' ].map( function ( v ) { return { label: tierLabel[ v ], value: v }; } ),
							onChange: function ( v ) { props.setAttributes( { tier: v } ); }
						} ),
						el( c.SelectControl, {
							label: __( 'Heading level', TD ),
							value: String( a.headingLevel ),
							options: [ '2', '3', '4' ].map( function ( v ) { return { label: 'H' + v, value: v }; } ),
							onChange: function ( v ) { props.setAttributes( { headingLevel: parseInt( v, 10 ) } ); }
						} ),
						el( c.TextControl, {
							label: __( 'Badge on each thumbnail', TD ),
							value: a.badgeLabel,
							help: __( 'Leave empty for no badge.', TD ),
							onChange: function ( v ) { props.setAttributes( { badgeLabel: v } ); }
						} )
					)
				),
				el( 'div', blockProps,
					el( be.RichText, {
						tagName: 'h' + ( a.headingLevel || 2 ),
						className: 'cg-editor-heading',
						value: a.heading,
						allowedFormats: [],
						placeholder: __( 'Heading (optional)', TD ),
						onChange: function ( v ) { props.setAttributes( { heading: v } ); }
					} ),
					el( 'div', { className: 'cg-editor-list' },
						el( be.InnerBlocks, { allowedBlocks: [ 'adams/compare-gallery-item' ], template: [ [ 'adams/compare-gallery-item' ] ], renderAppender: be.InnerBlocks.ButtonBlockAppender } )
					)
				)
			);
		},
		save: function () {
			return el( be.InnerBlocks.Content );
		}
	} );

	registerBlockType( 'adams/compare-gallery-item', {
		edit: function ( props ) {
			var a = props.attributes;
			var ctx = props.context || {};
			var added = 'added' === ctx[ 'adams/compareGalleryTier' ];
			var badge = ctx[ 'adams/compareGalleryBadge' ] || '';
			var blockProps = be.useBlockProps( { className: 'cg-editor-item' } );

			var fields = [ picField( props, 'thumb', __( 'Thumbnail (1200 x 750)', TD ) ) ];
			if ( added ) {
				fields.push( picField( props, 'full', __( 'Picture in the lightbox (1280 wide)', TD ) ) );
			} else {
				fields.push(
					picField( props, 'beforeCompare', __( 'Before, compare crop (1280 x 720)', TD ), __( 'Same size as the After crop.', TD ) ),
					picField( props, 'afterCompare', __( 'After, compare crop (1280 x 720)', TD ) ),
					picField( props, 'beforeFull', __( 'Before, full page (optional, 1280 wide)', TD ), __( 'Shown on the Before tab. Without it the compare crop is used.', TD ) ),
					picField( props, 'afterFull', __( 'After, full page (optional, 1280 wide)', TD ) ),
					picField( props, 'phoneBeforeCompare', __( 'Phone before, compare crop (optional)', TD ), __( 'The Phone tab appears only when a phone picture is set.', TD ) ),
					picField( props, 'phoneAfterCompare', __( 'Phone after, compare crop (optional)', TD ) ),
					picField( props, 'phoneBeforeFull', __( 'Phone before, full (optional, 390 wide)', TD ) ),
					picField( props, 'phoneAfterFull', __( 'Phone after, full (optional, 390 wide)', TD ) )
				);
			}

			return el( Fragment, null,
				el( be.InspectorControls, null,
					el( c.PanelBody, { title: __( 'Text', TD ), initialOpen: true },
						el( c.TextControl, { label: __( 'Title', TD ), value: a.title, onChange: function ( v ) { props.setAttributes( { title: v } ); } } ),
						el( c.TextareaControl, { label: __( 'Alt text of the thumbnail', TD ), value: a.alt, onChange: function ( v ) { props.setAttributes( { alt: v } ); } } )
					),
					el( c.PanelBody, { title: __( 'Pictures', TD ), initialOpen: true }, fields )
				),
				el( 'div', blockProps,
					a.thumb && a.thumb.url ? el( 'img', { src: a.thumb.url, alt: a.alt || '' } ) : el( 'div', { className: 'cg-editor-empty' }, __( 'Choose a thumbnail in the sidebar.', TD ) ),
					badge ? el( 'span', { className: 'cg-editor-badge' }, badge ) : null,
					el( be.RichText, {
						tagName: 'p',
						className: 'cg-editor-title',
						value: a.title,
						allowedFormats: [],
						placeholder: __( 'Title', TD ),
						onChange: function ( v ) { props.setAttributes( { title: v } ); }
					} )
				)
			);
		},
		save: function () {
			return null;
		}
	} );
}() );
