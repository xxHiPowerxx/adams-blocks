/**
 * Adams Hero Video — Frontend Script
 *
 * - Reveals the video once the iframe has loaded (data-loaded="true").
 * - Drives the play / pause button (WCAG 2.2.2) through the YouTube iframe
 *   API's postMessage commands, and keeps the button in step with the player.
 * - Honors prefers-reduced-motion: no autoplay and no video shown until the
 *   visitor chooses to play. Reacts if the preference changes while the page
 *   is open.
 *
 * No jQuery, no YouTube IFrame API script. Vanilla JS only. The iframe is never
 * created from script, so cookie-consent plugins that handle static iframes
 * keep working: this file only controls an iframe that already has a src.
 *
 * @package AdamsBlocks
 * @since   1.0.0
 */
( function () {
	'use strict';

	var reducedMotionQuery = window.matchMedia
		? window.matchMedia( '( prefers-reduced-motion: reduce )' )
		: null;

	// Milliseconds of no interaction before the button fades (never to zero).
	var CONTROLS_IDLE_DELAY = 5000;

	// One entry per hero block on the page.
	var heroVideos = [];

	/**
	 * @return {boolean} True when the visitor asks for reduced motion.
	 */
	function prefersReducedMotion() {
		return !! ( reducedMotionQuery && reducedMotionQuery.matches );
	}

	/**
	 * Wire up one hero block.
	 *
	 * @param {Element} block The .adams-hero-video element.
	 */
	function initHeroVideo( block ) {
		var iframe   = block.querySelector( '.jsHeroVideoIframe' );
		var toggle   = block.querySelector( '.jsHeroVideoToggle' );
		var videoWrap = block.querySelector( '.adams-hero-video__video-wrap' );

		// No iframe, or no src (a consent plugin removed it): nothing to control.
		if ( ! iframe || ! videoWrap || ! iframe.getAttribute( 'src' ) ) {
			return;
		}

		var targetOrigin = '';
		try {
			targetOrigin = new URL( iframe.src ).origin;
		} catch ( e ) {
			return;
		}

		var hero = {
			iframe:       iframe,
			targetOrigin: targetOrigin,
			loaded:       false,
			isPlaying:    false,
			userChoice:   '', // '', 'playing' or 'paused': the visitor's own choice.
			allowed:      true, // False while reduced motion keeps the video hidden.
			wantsPlay:    false,
			confirmedPlaying: false,
			handleMessage: null,
		};

		/**
		 * Send a command to the YouTube player.
		 *
		 * @param {string} command playVideo or pauseVideo.
		 */
		function sendCommand( command ) {
			try {
				iframe.contentWindow.postMessage(
					JSON.stringify( { event: 'command', func: command, args: [] } ),
					hero.targetOrigin
				);
			} catch ( e ) {
				// The player is not reachable yet. State is re-applied on load.
			}
		}

		/**
		 * Reflect the playing state in the block and the button.
		 *
		 * @param {boolean} isPlaying
		 */
		function renderState( isPlaying ) {
			var changed = hero.isPlaying !== isPlaying;
			hero.isPlaying = isPlaying;
			block.setAttribute( 'data-video-state', isPlaying ? 'playing' : 'paused' );

			if ( toggle ) {
				toggle.setAttribute(
					'aria-label',
					toggle.getAttribute( isPlaying ? 'data-label-pause' : 'data-label-play' )
				);
			}

			// Paused: keep the button fully visible. Playing: start the idle timer.
			if ( changed ) {
				wakeControls();
			}
		}

		/**
		 * Controls fade: fully visible on load and on any interaction, faded after
		 * CONTROLS_IDLE_DELAY of no interaction while the video plays. Never fades
		 * while paused, hovered or focused (a faded focus ring would not be
		 * visible), and the timer restarts when hover or focus ends.
		 */
		var idleTimer = 0;
		var controlsHovered = false;
		var controlsFocused = false;

		function setControlsActive( active ) {
			block.setAttribute( 'data-video-controls', active ? 'active' : 'idle' );
		}

		function startIdleTimer() {
			window.clearTimeout( idleTimer );

			if ( ! toggle || toggle.hidden || ! hero.isPlaying || controlsHovered || controlsFocused ) {
				return;
			}

			idleTimer = window.setTimeout( function () {
				if ( hero.isPlaying && ! controlsHovered && ! controlsFocused ) {
					setControlsActive( false );
				}
			}, CONTROLS_IDLE_DELAY );
		}

		function wakeControls() {
			setControlsActive( true );
			startIdleTimer();
		}

		/**
		 * Show or hide the video itself. Only matters under reduced motion; the
		 * stylesheet keeps the iframe hidden unless this is "true".
		 *
		 * @param {boolean} allowed
		 */
		function setAllowed( allowed ) {
			hero.allowed = allowed;
			block.setAttribute( 'data-video-allowed', allowed ? 'true' : 'false' );
		}

		var retryTimer = 0;

		/**
		 * Ask the player to play, and ask again a few times if it has not
		 * confirmed. The player can still be starting up when the iframe's load
		 * event fires, and a command sent too early is dropped.
		 *
		 * @param {number} attemptsLeft
		 */
		function requestPlay( attemptsLeft ) {
			window.clearTimeout( retryTimer );
			sendCommand( 'playVideo' );

			if ( attemptsLeft > 0 ) {
				retryTimer = window.setTimeout( function () {
					if ( hero.wantsPlay && ! hero.confirmedPlaying ) {
						requestPlay( attemptsLeft - 1 );
					}
				}, 1200 );
			}
		}

		function play() {
			setAllowed( true );
			hero.wantsPlay = true;
			requestPlay( 4 );
			renderState( true );
		}

		function pause() {
			hero.wantsPlay = false;
			hero.confirmedPlaying = false;
			window.clearTimeout( retryTimer );
			sendCommand( 'pauseVideo' );
			renderState( false );
		}

		/**
		 * Decide what the video should be doing, from the motion preference and
		 * anything the visitor has chosen. Called on load and on preference change.
		 */
		function applyMotionPreference() {
			if ( prefersReducedMotion() ) {
				if ( hero.userChoice === 'playing' ) {
					return;
				}
				setAllowed( false );
				pause();
				return;
			}

			setAllowed( true );
			if ( hero.userChoice === 'paused' ) {
				pause();
			} else {
				play();
			}
		}

		/**
		 * Make the button visible if the player can actually be controlled.
		 */
		function revealToggle() {
			if ( toggle && iframe.isConnected && iframe.getAttribute( 'src' ) ) {
				toggle.hidden = false;
				wakeControls();
			}
		}

		function onFrameLoaded() {
			if ( hero.loaded ) {
				return;
			}
			hero.loaded = true;

			videoWrap.setAttribute( 'data-loaded', 'true' );

			// Ask the player to report state changes back to us.
			try {
				iframe.contentWindow.postMessage(
					JSON.stringify( { event: 'listening', id: heroVideos.length, channel: 'widget' } ),
					hero.targetOrigin
				);
			} catch ( e ) {
				// Optimistic state from button presses still works.
			}

			revealToggle();

			// Playback is started by command (enablejsapi=1), not by the embed URL.
			applyMotionPreference();
		}

		// The embed is served with autoplay off (so no JavaScript means no
		// autoplay). Start from the right visual state; playback is started or
		// held once the iframe has loaded.
		if ( prefersReducedMotion() ) {
			setAllowed( false );
			renderState( false );
		} else {
			setAllowed( true );
			renderState( true );
		}

		iframe.addEventListener( 'load', onFrameLoaded );

		// The iframe may already have loaded before this script ran. The window
		// load event waits for iframes, so it is a reliable backstop.
		if ( document.readyState === 'complete' ) {
			onFrameLoaded();
		} else {
			window.addEventListener( 'load', onFrameLoaded );
		}

		if ( toggle ) {
			// Any pointer or touch activity over the hero brings the button back.
			block.addEventListener( 'pointermove', wakeControls );
			block.addEventListener( 'pointerdown', wakeControls );

			toggle.addEventListener( 'pointerenter', function () {
				controlsHovered = true;
				wakeControls();
			} );
			toggle.addEventListener( 'pointerleave', function () {
				controlsHovered = false;
				startIdleTimer();
			} );
			toggle.addEventListener( 'focus', function () {
				controlsFocused = true;
				wakeControls();
			} );
			toggle.addEventListener( 'blur', function () {
				controlsFocused = false;
				startIdleTimer();
			} );

			toggle.addEventListener( 'click', function () {
				if ( ! iframe.isConnected || ! iframe.getAttribute( 'src' ) ) {
					toggle.hidden = true;
					return;
				}
				if ( hero.isPlaying ) {
					hero.userChoice = 'paused';
					pause();
				} else {
					hero.userChoice = 'playing';
					play();
				}
			} );
		}

		// Keep the button truthful when the player changes state on its own.
		hero.handleMessage = function ( state ) {
			if ( state === 1 ) {
				hero.confirmedPlaying = true;
				renderState( true );
			} else if ( state === 2 ) {
				hero.confirmedPlaying = false;
				renderState( false );
			}
		};

		hero.applyMotionPreference = applyMotionPreference;

		heroVideos.push( hero );
	}

	/**
	 * Route player state messages to the right block.
	 *
	 * @param {MessageEvent} event
	 */
	function onPlayerMessage( event ) {
		if ( typeof event.data !== 'string' ) {
			return;
		}

		heroVideos.forEach( function ( hero ) {
			if (
				event.source !== hero.iframe.contentWindow ||
				event.origin !== hero.targetOrigin
			) {
				return;
			}

			var data;
			try {
				data = JSON.parse( event.data );
			} catch ( e ) {
				return;
			}

			if ( data.event === 'onStateChange' && typeof data.info === 'number' ) {
				hero.handleMessage( data.info );
			} else if (
				data.event === 'infoDelivery' &&
				data.info &&
				typeof data.info.playerState === 'number'
			) {
				hero.handleMessage( data.info.playerState );
			}
		} );
	}

	function onMotionPreferenceChange() {
		heroVideos.forEach( function ( hero ) {
			// A newer reduced-motion request outranks an earlier "play" choice.
			// A visitor's pause is kept either way.
			if ( prefersReducedMotion() && hero.userChoice === 'playing' ) {
				hero.userChoice = '';
			}

			if ( hero.loaded ) {
				hero.applyMotionPreference();
			}
		} );
	}

	function initHeroVideos() {
		var blocks = document.querySelectorAll( '.jsHeroVideo' );

		if ( ! blocks.length ) {
			return;
		}

		blocks.forEach( initHeroVideo );

		window.addEventListener( 'message', onPlayerMessage );

		if ( reducedMotionQuery ) {
			if ( reducedMotionQuery.addEventListener ) {
				reducedMotionQuery.addEventListener( 'change', onMotionPreferenceChange );
			} else if ( reducedMotionQuery.addListener ) {
				// Older Safari.
				reducedMotionQuery.addListener( onMotionPreferenceChange );
			}
		}
	}

	// Run when DOM is ready (script is in the footer, so readyState check is a
	// safety net for any edge case where it fires before parsing completes).
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', initHeroVideos );
	} else {
		initHeroVideos();
	}
} )();
