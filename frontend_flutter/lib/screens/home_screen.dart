/// Home Screen
///
/// Main screen displaying a list of verified government opportunities.
/// Features:
/// - Category filter chips
/// - Pull-to-refresh
/// - Animated list transitions
/// - Navigation to detail and preferences screens

import 'package:flutter/material.dart';
import '../models/opportunity.dart';
import '../services/api_service.dart';
import '../widgets/opportunity_card.dart';
import 'opportunity_detail_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<Opportunity> _opportunities = [];
  bool _loading = true;
  String? _error;
  String _selectedCategory = 'All';

  final List<String> _categories = ['All', 'UPSC', 'SSC', 'Banking', 'State'];

  @override
  void initState() {
    super.initState();
    _loadOpportunities();
  }

  Future<void> _loadOpportunities() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final opps = await ApiService.getOpportunities(
        category: _selectedCategory == 'All' ? null : _selectedCategory,
      );
      setState(() {
        _opportunities = opps;
        _loading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      body: Stack(
        children: [
          Positioned(
            top: -120,
            right: -80,
            child: _ambientBlob(const Color(0x403183DB), 250),
          ),
          Positioned(
            left: -90,
            bottom: 90,
            child: _ambientBlob(const Color(0x4022B8A5), 220),
          ),
          SafeArea(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          ShaderMask(
                            shaderCallback: (bounds) => const LinearGradient(
                              colors: [Color(0xFF1F2B40), Color(0xFF2F7DF4)],
                            ).createShader(bounds),
                            child: const Text(
                              'Prarambh',
                              style: TextStyle(
                                fontSize: 30,
                                fontWeight: FontWeight.w800,
                                color: Colors.white,
                                letterSpacing: -0.6,
                              ),
                            ),
                          ),
                          const Text(
                            'Government Opportunities',
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                              color: Color(0xFF5D7088),
                            ),
                          ),
                        ],
                      ),
                      IconButton(
                        onPressed: () => Navigator.pushNamed(context, '/preferences'),
                        icon: Container(
                          padding: const EdgeInsets.all(10),
                          decoration: _clayDecoration(radius: 14),
                          child: Icon(
                            Icons.tune_rounded,
                            size: 22,
                            color: scheme.onSurface,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 18),
                SizedBox(
                  height: 44,
                  child: ListView.builder(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    itemCount: _categories.length,
                    itemBuilder: (context, index) {
                      final cat = _categories[index];
                      final isSelected = _selectedCategory == cat;
                      return Padding(
                        padding: const EdgeInsets.only(right: 10),
                        child: FilterChip(
                          selected: isSelected,
                          label: Text(cat),
                          onSelected: (_) {
                            setState(() => _selectedCategory = cat);
                            _loadOpportunities();
                          },
                          selectedColor: const Color(0xFF2F7DF4),
                          backgroundColor: const Color(0xFFE6EDF9),
                          labelStyle: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                            color: isSelected ? Colors.white : const Color(0xFF586D86),
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(999),
                            side: BorderSide(
                              color: isSelected
                                  ? const Color(0xFF2F7DF4)
                                  : Colors.white.withValues(alpha: 0.85),
                            ),
                          ),
                          showCheckmark: false,
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        ),
                      );
                    },
                  ),
                ),
                const SizedBox(height: 14),
                Expanded(
                  child: _buildContent(),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildContent() {
    if (_loading) {
      return const Center(
        child: CircularProgressIndicator(
          color: Color(0xFF2F7DF4),
          strokeWidth: 3,
        ),
      );
    }

    if (_error != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Text('😵', style: TextStyle(fontSize: 48)),
            const SizedBox(height: 16),
            Text(
              'Failed to load opportunities',
              style: const TextStyle(
                color: Color(0xFF30435E),
                fontSize: 16,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              _error!,
              style: const TextStyle(
                color: Color(0xFF6A7D95),
                fontSize: 13,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 20),
            ElevatedButton(
              onPressed: _loadOpportunities,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF2F7DF4),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
              child: const Text('Retry'),
            ),
          ],
        ),
      );
    }

    if (_opportunities.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Text('📭', style: TextStyle(fontSize: 48)),
            const SizedBox(height: 16),
            Text(
              'No opportunities found',
              style: const TextStyle(
                color: Color(0xFF30435E),
                fontSize: 16,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _loadOpportunities,
      color: const Color(0xFF2F7DF4),
      child: ListView.builder(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: _opportunities.length,
        itemBuilder: (context, index) {
          final opp = _opportunities[index];
          return OpportunityCard(
            opportunity: opp,
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => OpportunityDetailScreen(opportunity: opp),
                ),
              );
            },
          );
        },
      ),
    );
  }

  Widget _ambientBlob(Color color, double size) {
    return IgnorePointer(
      child: Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          gradient: RadialGradient(
            colors: [color, color.withValues(alpha: 0)],
          ),
        ),
      ),
    );
  }

  BoxDecoration _clayDecoration({double radius = 16}) {
    return BoxDecoration(
      color: const Color(0xFFE6EDF9),
      borderRadius: BorderRadius.circular(radius),
      border: Border.all(color: Colors.white.withValues(alpha: 0.85)),
      boxShadow: const [
        BoxShadow(
          color: Color(0x5098A8BE),
          offset: Offset(8, 8),
          blurRadius: 18,
        ),
        BoxShadow(
          color: Colors.white,
          offset: Offset(-7, -7),
          blurRadius: 16,
        ),
      ],
    );
  }
}
