<?php
/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/**
 * Plugin Name: Pixxle Sense Local Assistant
 * Description: Chat documentaire local sans LLM, à intégrer avec le shortcode [sense_assistant].
 * Version: 1.0.0-beta.1
 * Requires at least: 6.5
 * Requires PHP: 7.4
 * License: Apache-2.0
 * License URI: https://www.apache.org/licenses/LICENSE-2.0
 * Text Domain: sense-local
 */

if (!defined('ABSPATH')) { exit; }

/** Only public HTTP(S) JSON resources hosted on the site's own origin. */
function pixxle_sense_index_url($value) {
    $value = trim((string) $value);
    if ($value === '') { return ''; }
    if (preg_match('/[\\\\\x00-\x20\x7f]/', $value)) { return false; }
    $home = wp_parse_url(home_url('/'));
    if (!$home || empty($home['scheme']) || empty($home['host'])) { return false; }
    if (substr($value, 0, 1) === '/' && substr($value, 0, 2) !== '//') {
        $origin = $home['scheme'] . '://' . $home['host'];
        if (isset($home['port'])) { $origin .= ':' . $home['port']; }
        $value = $origin . $value;
    }
    $url = wp_parse_url($value);
    if (!$url || empty($url['scheme']) || empty($url['host']) ||
        !in_array(strtolower($url['scheme']), array('http', 'https'), true) ||
        isset($url['user']) || isset($url['pass']) || isset($url['fragment']) ||
        strtolower($url['scheme']) !== strtolower($home['scheme']) ||
        strtolower($url['host']) !== strtolower($home['host'])) { return false; }
    $port = isset($url['port']) ? $url['port'] : (strtolower($url['scheme']) === 'https' ? 443 : 80);
    $home_port = isset($home['port']) ? $home['port'] : (strtolower($home['scheme']) === 'https' ? 443 : 80);
    if ($port !== $home_port) { return false; }
    return esc_url_raw($value, array('http', 'https'));
}

/** Branding URLs may use the site's own paths or an explicit HTTP(S) CDN. */
function pixxle_sense_brand_url($value) {
    $value = trim((string) $value);
    if ($value === '' || preg_match('/[\\x00-\\x20\\x7f]/', $value) || strpos($value, chr(92)) !== false) { return ''; }
    if (substr($value, 0, 1) === '/' && substr($value, 0, 2) !== '//') {
        $home = wp_parse_url(home_url('/'));
        if (!$home || empty($home['scheme']) || empty($home['host'])) { return ''; }
        $value = $home['scheme'] . '://' . $home['host'] . (isset($home['port']) ? ':' . $home['port'] : '') . $value;
    }
    $url = wp_parse_url($value);
    if (!$url || empty($url['scheme']) || empty($url['host']) || !in_array(strtolower($url['scheme']), array('http', 'https'), true) || isset($url['user']) || isset($url['pass'])) { return ''; }
    return esc_url_raw($value, array('http', 'https'));
}

function pixxle_sense_shortcode($attributes = array()) {
    if (is_admin() || is_feed()) { return ''; }
    $provided = $attributes;
    $attributes = shortcode_atts(array('lang' => 'auto', 'title' => 'Pixxle Sense · Aide', 'subject' => '', 'index' => '', 'root' => '', 'logo' => '', 'logo_alt' => '', 'subtitle' => '', 'welcome' => 'Posez une question sur le contenu de ce site.', 'placeholder' => 'Posez votre question…', 'brand' => 'Pixxle Sense', 'brand_url' => '', 'branding' => 'true', 'chat_style' => 'auto', 'bubble_radius' => '22', 'message_gap' => '16', 'conversation_width' => '800', 'user_bubble_color' => '', 'user_text_color' => '', 'answer_bubble_color' => '', 'answer_text_color' => '', 'font_family' => '', 'accent' => '#53ddae', 'theme' => 'dark', 'design' => 'modern', 'background' => '', 'color' => '', 'presentation' => 'chat', 'display' => 'inline', 'appearance' => '', 'button_label' => 'Demander à Pixxle Sense', 'response_mode' => 'instant'), $attributes, 'sense_assistant');
    $index = pixxle_sense_index_url($attributes['index']);
    if ($index === false) {
        return '<p role="status">' . esc_html__('Pixxle Sense : utilisez une URL d’index HTTP(S) sur le même domaine que ce site.', 'sense-local') . '</p>';
    }
    $options = array(
        'language' => preg_match('/^(auto|[a-z]{2,3}([-_][a-z0-9]{2,8})*)$/i', $attributes['lang']) ? strtolower($attributes['lang']) : 'auto',
        'title' => sanitize_text_field($attributes['title']),
        'subject' => sanitize_text_field($attributes['subject']),
        'logoUrl' => pixxle_sense_brand_url($attributes['logo']),
        'logoAlt' => sanitize_text_field($attributes['logo_alt']),
        'subtitle' => sanitize_text_field($attributes['subtitle']),
        'welcomeMessage' => sanitize_text_field($attributes['welcome']),
        'placeholder' => sanitize_text_field($attributes['placeholder']),
        'brandingText' => sanitize_text_field($attributes['brand']),
        'brandingUrl' => pixxle_sense_brand_url($attributes['brand_url']),
        'showBranding' => !in_array(strtolower(trim((string) $attributes['branding'])), array('false', '0', 'off', 'no'), true),
        'chatStyle' => sanitize_text_field($attributes['chat_style']),
        'bubbleRadius' => sanitize_text_field($attributes['bubble_radius']),
        'messageGap' => sanitize_text_field($attributes['message_gap']),
        'conversationWidth' => sanitize_text_field($attributes['conversation_width']),
        'userBubbleColor' => sanitize_text_field($attributes['user_bubble_color']),
        'userTextColor' => sanitize_text_field($attributes['user_text_color']),
        'answerBubbleColor' => sanitize_text_field($attributes['answer_bubble_color']),
        'answerTextColor' => sanitize_text_field($attributes['answer_text_color']),
        'fontFamily' => sanitize_text_field($attributes['font_family']),
        'accentColor' => preg_match('/^#[0-9a-f]{3}([0-9a-f]{3})?$/i', $attributes['accent']) ? $attributes['accent'] : '#53ddae',
        'theme' => $attributes['theme'] === 'light' ? 'light' : 'dark',
        'design' => $attributes['design'] === 'glass' ? 'glass' : 'modern',
        'backgroundColor' => preg_match('/^#[0-9a-f]{3}([0-9a-f]{3})?$/i', $attributes['background']) ? $attributes['background'] : '',
        'textColor' => preg_match('/^#[0-9a-f]{3}([0-9a-f]{3})?$/i', $attributes['color']) ? $attributes['color'] : '',
        'presentation' => $attributes['presentation'] === 'search' ? 'search' : 'chat',
        'display' => $attributes['display'] === 'dialog' ? 'dialog' : 'inline',
        'buttonLabel' => sanitize_text_field($attributes['button_label']),
        'responseMode' => $attributes['response_mode'] === 'word' ? 'word' : 'instant',
    );
    foreach (array('title' => 'title', 'welcome' => 'welcomeMessage', 'placeholder' => 'placeholder', 'brand' => 'brandingText', 'button_label' => 'buttonLabel') as $attribute => $option) {
        if (!array_key_exists($attribute, $provided)) { unset($options[$option]); }
    }
    if (in_array($attributes['appearance'], array('search', 'button'), true)) { $options['trigger'] = $attributes['appearance']; }
    if ($index !== '') { $options['indexUrl'] = $index; }
    if ($attributes['root'] !== '') { $options['rootSelector'] = sanitize_text_field($attributes['root']); }
    wp_enqueue_script('pixxle-sense-local', plugins_url('assets/bootstrap.js', __FILE__), array(), '1.0.0-beta.1', true);
    return '<div class="sense-wordpress" data-sense-ignore data-sense-wordpress="' . esc_attr(wp_json_encode($options)) . '">' .
        '<p role="status">' . esc_html__('Chargement de l’aide locale Pixxle Sense…', 'sense-local') . '</p>' .
        '<noscript>' . esc_html__('Activez JavaScript pour utiliser cette aide.', 'sense-local') . '</noscript></div>';
}

// Footer enqueue works for shortcodes rendered after wp_head, including block themes.
function pixxle_sense_module_tag($tag, $handle, $src) {
    if ($handle !== 'pixxle-sense-local') { return $tag; }
    return wp_get_script_tag(array('type' => 'module', 'src' => $src, 'id' => 'pixxle-sense-local-js'));
}

add_shortcode('sense_assistant', 'pixxle_sense_shortcode');
add_filter('script_loader_tag', 'pixxle_sense_module_tag', 10, 3);
