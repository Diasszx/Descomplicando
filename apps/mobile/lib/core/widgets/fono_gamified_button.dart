import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

enum FonoGamifiedButtonVariant {
  primary,
  highlight,
}

/// Botão tátil 3D inspirado no `Button variant="gamified"` da Web.
/// Respeita alvo mínimo de toque (`>= 48dp`) e `MediaQuery.disableAnimations`.
class FonoGamifiedButton extends StatefulWidget {
  const FonoGamifiedButton({
    super.key,
    required this.onPressed,
    required this.child,
    this.variant = FonoGamifiedButtonVariant.primary,
    this.semanticLabel,
  });

  final VoidCallback? onPressed;
  final Widget child;
  final FonoGamifiedButtonVariant variant;
  final String? semanticLabel;

  @override
  State<FonoGamifiedButton> createState() => _FonoGamifiedButtonState();
}

class _FonoGamifiedButtonState extends State<FonoGamifiedButton> {
  bool _isPressed = false;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final fonoTheme = context.fonoTheme;
    final disableAnimations = MediaQuery.of(context).disableAnimations;
    final isEnabled = widget.onPressed != null;

    final Color backgroundColor;
    final Color foregroundColor;
    final Color bottomBorderColor;

    if (!isEnabled) {
      backgroundColor = colorScheme.outline;
      foregroundColor = colorScheme.onSurfaceVariant;
      bottomBorderColor = colorScheme.outline;
    } else if (widget.variant == FonoGamifiedButtonVariant.highlight) {
      backgroundColor = fonoTheme.highlight;
      foregroundColor = fonoTheme.highlightForeground;
      bottomBorderColor = fonoTheme.statusEasy;
    } else {
      backgroundColor = colorScheme.primary;
      foregroundColor = colorScheme.onPrimary;
      bottomBorderColor = fonoTheme.primaryHover;
    }

    final pressedOffset = (!disableAnimations && _isPressed && isEnabled) ? 2.0 : 0.0;
    final borderBottomWidth = (!disableAnimations && _isPressed && isEnabled) ? 2.0 : 4.0;

    return Semantics(
      button: true,
      enabled: isEnabled,
      label: widget.semanticLabel,
      child: GestureDetector(
        onTapDown: isEnabled ? (_) => setState(() => _isPressed = true) : null,
        onTapUp: isEnabled ? (_) => setState(() => _isPressed = false) : null,
        onTapCancel: isEnabled ? () => setState(() => _isPressed = false) : null,
        onTap: widget.onPressed,
        child: AnimatedContainer(
          duration: disableAnimations
              ? Duration.zero
              : const Duration(milliseconds: 90),
          transform: Matrix4.translationValues(0, pressedOffset, 0),
          constraints: const BoxConstraints(minWidth: 48, minHeight: 50),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          decoration: BoxDecoration(
            color: backgroundColor,
            borderRadius: BorderRadius.circular(14),
            border: Border(
              bottom: BorderSide(
                color: bottomBorderColor,
                width: borderBottomWidth,
              ),
            ),
          ),
          child: DefaultTextStyle.merge(
            style: TextStyle(
              color: foregroundColor,
              fontSize: 15,
              fontWeight: FontWeight.w700,
            ),
            child: IconTheme.merge(
              data: IconThemeData(color: foregroundColor, size: 20),
              child: Center(child: widget.child),
            ),
          ),
        ),
      ),
    );
  }
}
