/// Opportunity Card Widget
///
/// Reusable card displaying a single opportunity with:
/// - Category badge with color coding
/// - Title and posted date
/// - Tap to navigate to detail screen

import 'package:flutter/material.dart';
import '../models/opportunity.dart';

class OpportunityCard extends StatelessWidget {
  final Opportunity opportunity;
  final VoidCallback? onTap;

  const OpportunityCard({
    super.key,
    required this.opportunity,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        decoration: BoxDecoration(
          color: const Color(0xFFE5ECF8),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: Colors.white.withValues(alpha: 0.86),
          ),
          boxShadow: const [
            BoxShadow(
              color: Color(0x4A95A7BE),
              offset: Offset(7, 8),
              blurRadius: 18,
            ),
            BoxShadow(
              color: Colors.white,
              offset: Offset(-7, -7),
              blurRadius: 16,
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Top row: category badge + date
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  _buildCategoryBadge(),
                  if (opportunity.postedDate != null)
                    Text(
                      '📅 ${opportunity.postedDate}',
                      style: const TextStyle(
                        fontSize: 11,
                        color: Color(0xFF637892),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 12),

              // Title
              Text(
                opportunity.title,
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF24354E),
                  height: 1.4,
                ),
                maxLines: 3,
                overflow: TextOverflow.ellipsis,
              ),
              const SizedBox(height: 12),

              // Bottom row: state + arrow
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Icon(
                        Icons.location_on_outlined,
                        size: 14,
                        color: const Color(0xFF627892),
                      ),
                      const SizedBox(width: 4),
                      Text(
                        opportunity.state,
                        style: const TextStyle(
                          fontSize: 12,
                          color: Color(0xFF637892),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                  Icon(
                    Icons.arrow_forward_rounded,
                    size: 18,
                    color: Color(opportunity.categoryColor),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildCategoryBadge() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: Color(opportunity.categoryColor).withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(100),
        border: Border.all(
          color: Color(opportunity.categoryColor).withValues(alpha: 0.3),
        ),
      ),
      child: Text(
        opportunity.category,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w700,
          color: Color(opportunity.categoryColor),
          letterSpacing: 0.5,
        ),
      ),
    );
  }
}
