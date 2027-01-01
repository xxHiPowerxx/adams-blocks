/**
 * Compare gallery lightbox (a native <dialog>, no library).
 *
 * Tiles (.cg-tile[data-cg]) open it on the Compare tab; the same script exposes window.adamsCompareLightbox.open( items, index, opener ) so
 * any page can open it with its own pictures (the before and after slider on a work item does).
 *
 * An item is { kind: 'compare' | 'added', title, alt, compare: { before, after }, full: { before, after }, phone: { compare, full }, image },
 * and a picture is { src, w, h }. Only the tab being shown builds its images, so nothing else is downloaded.
 */
( function () {
	'use strict';

	var dialog = null;
	var state = { items: [], index: 0, tab: 'compare', opener: null, built: {} };
	var reduce = window.matchMedia ? window.matchMedia( '(prefers-reduced-motion: reduce)' ) : { matches: false };

	var ICON = {
		close: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
		prev: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
		next: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
	};
	var TAB_LABEL = { compare: 'Compare', before: 'Before', after: 'After', phone: 'Phone' };

	function node( tag, className, attrs ) {
		var n = document.createElement( tag );
		if ( className ) {
			n.className = className;
		}
		Object.keys( attrs || {} ).forEach( function ( k ) {
			n.setAttribute( k, attrs[ k ] );
		} );
		return n;
	}

	function img( pic, alt, extra ) {
		var i = node( 'img', '', { alt: alt || '', decoding: 'async' } );
		if ( pic.w && pic.h ) {
			i.width = pic.w;
			i.height = pic.h;
		}
		i.src = pic.src;
		if ( extra ) {
			i.className = extra;
		}
		return i;
	}

	function tabsFor( item ) {
		if ( 'added' === item.kind ) {
			return [];
		}
		var tabs = [ 'compare' ];
		if ( item.full && item.full.before || item.compare.before ) {
			tabs.push( 'before' );
		}
		if ( item.full && item.full.after || item.compare.after ) {
			tabs.push( 'after' );
		}
		var p = item.phone || {};
		var pc = p.compare || {};
		var pf = p.full || {};
		if ( pc.before && pc.after || pf.before || pf.after ) {
			tabs.push( 'phone' );
		}
		return tabs;
	}

	function slider( before, after, beforeAlt, afterAlt, phone ) {
		var ratio = before.w && before.h ? before.w / before.h : 16 / 9;
		var frame = node( 'div', 'cg-frame' + ( phone ? ' is-phone' : '' ) );
		frame.style.setProperty( '--cg-ratio', String( ratio ) );
		frame.style.aspectRatio = before.w && before.h ? before.w + ' / ' + before.h : '16 / 9';
		frame.appendChild( img( after, afterAlt, 'cg-after' ) );
		frame.appendChild( img( before, beforeAlt, 'cg-before' ) );
		var divider = node( 'span', 'cg-divider', { 'aria-hidden': 'true' } );
		var range = node( 'input', 'cg-range', { type: 'range', min: '0', max: '100', value: '50', step: '1', 'aria-label': 'Compare before and after' } );
		function move() {
			frame.style.setProperty( '--cg-pos', range.value + '%' );
			frame.style.setProperty( '--cg-clip', ( 100 - range.value ) + '%' );
			range.setAttribute( 'aria-valuetext', range.value + ' percent before' );
		}
		range.addEventListener( 'input', move );
		frame.appendChild( range );
		frame.appendChild( divider );
		move();
		var wrap = node( 'div' );
		wrap.appendChild( frame );
		var labels = node( 'p', 'cg-labels' );
		labels.appendChild( node( 'span' ) ).textContent = 'Before';
		labels.appendChild( node( 'span' ) ).textContent = 'After';
		wrap.appendChild( labels );
		return wrap;
	}

	function fill( panel, item, tab ) {
		var title = item.title || item.alt || '';
		var before = ( item.full && item.full.before ) || ( item.compare && item.compare.before );
		var after = ( item.full && item.full.after ) || ( item.compare && item.compare.after );
		if ( 'added' === item.kind ) {
			panel.className += ' is-single';
			panel.appendChild( img( item.image, item.alt || title ) );
		} else if ( 'compare' === tab ) {
			panel.appendChild( slider( item.compare.before, item.compare.after, 'Before: ' + title, item.alt || 'After: ' + title, false ) );
		} else if ( 'before' === tab ) {
			panel.appendChild( img( before, 'Before: ' + title ) );
		} else if ( 'after' === tab ) {
			panel.appendChild( img( after, item.alt || 'After: ' + title ) );
		} else if ( 'phone' === tab ) {
			var pc = item.phone.compare || {};
			var pf = item.phone.full || {};
			if ( pc.before && pc.after ) {
				panel.appendChild( slider( pc.before, pc.after, 'Phone before: ' + title, 'Phone after: ' + title, true ) );
			}
			if ( pf.before || pf.after ) {
				var grid = node( 'div', 'cg-phone-fulls' );
				[ [ 'before', 'Before' ], [ 'after', 'After' ] ].forEach( function ( k ) {
					if ( pf[ k[ 0 ] ] ) {
						var fig = node( 'figure' );
						fig.appendChild( img( pf[ k[ 0 ] ], 'Phone ' + k[ 1 ].toLowerCase() + ': ' + title ) );
						fig.appendChild( node( 'figcaption' ) ).textContent = k[ 1 ];
						grid.appendChild( fig );
					}
				} );
				panel.appendChild( grid );
			}
		}
	}

	function build() {
		dialog = node( 'dialog', 'cg-dialog', { 'aria-labelledby': 'cg-dlg-title' } );
		dialog.innerHTML =
			'<div class="cg-bar"><h2 class="cg-bar-title" id="cg-dlg-title"></h2><span class="cg-count" aria-live="polite"></span>' +
			'<button type="button" class="cg-btn cg-close" aria-label="Close">' + ICON.close + '</button></div>' +
			'<div class="cg-tabs" role="tablist" aria-label="Views"></div>' +
			'<div class="cg-body"><button type="button" class="cg-btn cg-nav is-prev" aria-label="Previous item">' + ICON.prev + '</button>' +
			'<div class="cg-panels"></div>' +
			'<button type="button" class="cg-btn cg-nav is-next" aria-label="Next item">' + ICON.next + '</button></div>';
		var panels = dialog.querySelector( '.cg-panels' );
		document.body.appendChild( dialog );

		dialog.querySelector( '.cg-close' ).addEventListener( 'click', function () {
			dialog.close();
		} );
		dialog.querySelector( '.is-prev' ).addEventListener( 'click', function () {
			go( -1 );
		} );
		dialog.querySelector( '.is-next' ).addEventListener( 'click', function () {
			go( 1 );
		} );
		// A click on the backdrop (the dialog element itself) closes it.
		dialog.addEventListener( 'click', function ( e ) {
			if ( e.target === dialog ) {
				dialog.close();
			}
		} );
		dialog.addEventListener( 'close', function () {
			document.documentElement.classList.remove( 'cg-lock' );
			var opener = state.opener;
			state.opener = null;
			if ( opener && document.contains( opener ) ) {
				opener.focus();
			}
		} );
		dialog.addEventListener( 'keydown', function ( e ) {
			var t = e.target;
			if ( 'ArrowLeft' !== e.key && 'ArrowRight' !== e.key ) {
				return;
			}
			if ( t.classList.contains( 'cg-range' ) ) {
				return; // The slider owns the arrow keys.
			}
			if ( t.getAttribute( 'role' ) === 'tab' ) {
				var tabs = [].slice.call( dialog.querySelectorAll( '[role="tab"]' ) );
				var i = tabs.indexOf( t ) + ( 'ArrowRight' === e.key ? 1 : -1 );
				var next = tabs[ ( i + tabs.length ) % tabs.length ];
				e.preventDefault();
				select( next.getAttribute( 'data-tab' ), true );
				return;
			}
			if ( state.items.length > 1 ) {
				e.preventDefault();
				go( 'ArrowRight' === e.key ? 1 : -1 );
			}
		} );
	}

	function select( tab, focus ) {
		var item = state.items[ state.index ];
		state.tab = tab;
		[].forEach.call( dialog.querySelectorAll( '[role="tab"]' ), function ( t ) {
			var on = t.getAttribute( 'data-tab' ) === tab;
			t.setAttribute( 'aria-selected', on ? 'true' : 'false' );
			t.tabIndex = on ? 0 : -1;
			if ( on && focus ) {
				t.focus();
			}
		} );
		var panels = dialog.querySelector( '.cg-panels' );
		var key = state.index + ':' + tab;
		[].forEach.call( panels.children, function ( p ) {
			p.hidden = p.getAttribute( 'data-key' ) !== key;
		} );
		if ( ! state.built[ key ] ) {
			var panel = node( 'div', 'cg-panel', { role: 'tabpanel', 'data-key': key, tabindex: '0', 'aria-label': ( TAB_LABEL[ tab ] || 'Picture' ) } );
			if ( tabsFor( item ).length ) {
				panel.setAttribute( 'aria-labelledby', 'cg-tab-' + tab );
			}
			fill( panel, item, tab );
			panels.appendChild( panel );
			state.built[ key ] = true;
		}
	}

	function show( index, tab ) {
		state.index = index;
		state.built = {};
		var item = state.items[ index ];
		dialog.querySelector( '.cg-panels' ).textContent = '';
		dialog.querySelector( '.cg-bar-title' ).textContent = item.title || item.alt || '';
		dialog.querySelector( '.cg-count' ).textContent = state.items.length > 1 ? ( index + 1 ) + ' of ' + state.items.length : '';
		var tabs = tabsFor( item );
		var list = dialog.querySelector( '.cg-tabs' );
		list.textContent = '';
		list.hidden = ! tabs.length;
		tabs.forEach( function ( t ) {
			var b = node( 'button', 'cg-tab', { type: 'button', role: 'tab', id: 'cg-tab-' + t, 'data-tab': t } );
			b.textContent = TAB_LABEL[ t ];
			b.addEventListener( 'click', function () {
				select( t, false );
			} );
			list.appendChild( b );
		} );
		var multi = state.items.length > 1;
		dialog.querySelector( '.is-prev' ).hidden = ! multi;
		dialog.querySelector( '.is-next' ).hidden = ! multi;
		select( tabs.indexOf( tab ) > -1 ? tab : ( tabs[ 0 ] || 'single' ), false );
	}

	function go( step ) {
		var n = state.items.length;
		show( ( state.index + step + n ) % n, 'compare' );
	}

	function open( items, index, opener ) {
		if ( ! items || ! items.length ) {
			return;
		}
		if ( ! dialog ) {
			build();
		}
		state.items = items;
		state.opener = opener || document.activeElement;
		show( index || 0, 'compare' );
		document.documentElement.classList.add( 'cg-lock' );
		if ( ! dialog.open ) {
			dialog.showModal();
		}
		// Focus the close button first so the tab and slider are reachable without scrolling the panel.
		dialog.querySelector( '.cg-close' ).focus();
	}

	window.adamsCompareLightbox = { open: open, reducedMotion: function () { return reduce.matches; } };

	document.addEventListener( 'click', function ( e ) {
		var tile = e.target.closest ? e.target.closest( '.cg-tile[data-cg]' ) : null;
		if ( ! tile ) {
			return;
		}
		var section = tile.closest( '.cg' );
		var tiles = [].slice.call( section.querySelectorAll( '.cg-tile[data-cg]' ) );
		var items = [];
		tiles.forEach( function ( t ) {
			try {
				items.push( JSON.parse( t.getAttribute( 'data-cg' ) ) );
			} catch ( err ) {
				items.push( null );
			}
		} );
		var index = tiles.indexOf( tile );
		if ( ! items[ index ] ) {
			return;
		}
		open( items.filter( Boolean ), items.slice( 0, index ).filter( Boolean ).length, tile );
	} );
}() );
