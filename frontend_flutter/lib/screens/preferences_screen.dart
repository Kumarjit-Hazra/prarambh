/// Preferences Screen
///
/// Allows users to select notification preferences:
/// - Categories they're interested in (UPSC, SSC, Banking, State)
/// - States/regions they want to track
///
/// Saves preferences locally and syncs with the backend.

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class PreferencesScreen extends StatefulWidget {
  const PreferencesScreen({super.key});

  @override
  State<PreferencesScreen> createState() => _PreferencesScreenState();
}

class _PreferencesScreenState extends State<PreferencesScreen> {
  final Set<String> _selectedCategories = {};
  final Set<String> _selectedStates = {};
  bool _notificationsEnabled = true;
  bool _saving = false;

  final List<Map<String, dynamic>> _categories = [
    {'name': 'UPSC', 'icon': '🏛️', 'color': 0xFF6366F1},
    {'name': 'SSC', 'icon': '📋', 'color': 0xFF3B82F6},
    {'name': 'Banking', 'icon': '🏦', 'color': 0xFF10B981},
    {'name': 'State', 'icon': '🏢', 'color': 0xFFF59E0B},
    {'name': 'Defence', 'icon': '🎖️', 'color': 0xFFEF4444},
    {'name': 'Railway', 'icon': '🚂', 'color': 0xFF8B5CF6},
  ];

  final List<String> _states = [
    'All India',
    'Andhra Pradesh',
    'Bihar',
    'Delhi',
    'Gujarat',
    'Karnataka',
    'Kerala',
    'Madhya Pradesh',
    'Maharashtra',
    'Rajasthan',
    'Tamil Nadu',
    'Telangana',
    'Uttar Pradesh',
    'West Bengal',
  ];

  @override
  void initState() {
    super.initState();
    _loadPreferences();
  }

  Future<void> _loadPreferences() async {
    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _selectedCategories.addAll(
        prefs.getStringList('pref_categories') ?? [],
      );
      _selectedStates.addAll(
        prefs.getStringList('pref_states') ?? ['All India'],
      );
      _notificationsEnabled = prefs.getBool('pref_notifications') ?? true;
    });
  }

  Future<void> _savePreferences() async {
    setState(() => _saving = true);

    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setStringList(
        'pref_categories',
        _selectedCategories.toList(),
      );
      await prefs.setStringList('pref_states', _selectedStates.toList());
      await prefs.setBool('pref_notifications', _notificationsEnabled);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: const Text('✅ Preferences saved!'),
            backgroundColor: const Color(0xFF111827),
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(10),
            ),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to save: $e'),
            backgroundColor: const Color(0xFFEF4444),
          ),
        );
      }
    } finally {
      setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Preferences'),
        actions: [
          TextButton(
            onPressed: _saving ? null : _savePreferences,
            child: Text(
              _saving ? 'Saving...' : 'Save',
              style: const TextStyle(
                color: Color(0xFF2F7DF4),
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          // Notifications toggle
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFFE5ECF8),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: Colors.white.withValues(alpha: 0.86),
              ),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x4898A8BE),
                  offset: Offset(8, 8),
                  blurRadius: 18,
                ),
                BoxShadow(
                  color: Colors.white,
                  offset: Offset(-7, -7),
                  blurRadius: 16,
                ),
              ],
            ),
            child: Row(
              children: [
                const Icon(Icons.notifications_rounded,
                    color: Color(0xFF2F7DF4)),
                const SizedBox(width: 12),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Push Notifications',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF1F314A),
                        ),
                      ),
                      Text(
                        'Get notified about new opportunities',
                        style: TextStyle(
                          fontSize: 12,
                          color: Color(0xFF617691),
                        ),
                      ),
                    ],
                  ),
                ),
                Switch(
                  value: _notificationsEnabled,
                  onChanged: (v) => setState(() => _notificationsEnabled = v),
                  activeColor: const Color(0xFF2F7DF4),
                ),
              ],
            ),
          ),

          const SizedBox(height: 28),

          // Categories section
          const Text(
            'CATEGORIES',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: Color(0xFF657A93),
              letterSpacing: 1,
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: _categories.map((cat) {
              final selected = _selectedCategories.contains(cat['name']);
              return GestureDetector(
                onTap: () {
                  setState(() {
                    if (selected) {
                      _selectedCategories.remove(cat['name']);
                    } else {
                      _selectedCategories.add(cat['name']);
                    }
                  });
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 12,
                  ),
                  decoration: BoxDecoration(
                    color: selected
                        ? Color(cat['color'] as int).withValues(alpha: 0.15)
                        : const Color(0xFFE7EEF9),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: selected
                          ? Color(cat['color'] as int).withValues(alpha: 0.4)
                          : Colors.white.withValues(alpha: 0.86),
                      width: selected ? 1.5 : 1,
                    ),
                    boxShadow: const [
                      BoxShadow(
                        color: Color(0x3898A8BE),
                        offset: Offset(6, 6),
                        blurRadius: 14,
                      ),
                      BoxShadow(
                        color: Colors.white,
                        offset: Offset(-6, -6),
                        blurRadius: 12,
                      ),
                    ],
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(cat['icon'] as String, style: const TextStyle(fontSize: 18)),
                      const SizedBox(width: 8),
                      Text(
                        cat['name'] as String,
                        style: TextStyle(
                          fontWeight: FontWeight.w600,
                          color: selected
                              ? Color(cat['color'] as int)
                              : const Color(0xFF5D728B),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),

          const SizedBox(height: 28),

          // States section
          const Text(
            'STATES / REGIONS',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: Color(0xFF657A93),
              letterSpacing: 1,
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _states.map((state) {
              final selected = _selectedStates.contains(state);
              return FilterChip(
                selected: selected,
                label: Text(state),
                onSelected: (_) {
                  setState(() {
                    if (selected) {
                      _selectedStates.remove(state);
                    } else {
                      _selectedStates.add(state);
                    }
                  });
                },
                selectedColor: const Color(0xFF2F7DF4).withValues(alpha: 0.2),
                backgroundColor: const Color(0xFFE7EEF9),
                labelStyle: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: selected
                      ? const Color(0xFF2F7DF4)
                      : const Color(0xFF5D728B),
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                  side: BorderSide(
                    color: selected
                        ? const Color(0xFF2F7DF4).withValues(alpha: 0.45)
                        : Colors.white.withValues(alpha: 0.85),
                  ),
                ),
                showCheckmark: false,
              );
            }).toList(),
          ),
        ],
      ),
    );
  }
}
