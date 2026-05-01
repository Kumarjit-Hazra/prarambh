/// Opportunity Data Model
///
/// Represents a government opportunity (job/exam/scholarship)
/// fetched from the backend API.

class Opportunity {
  final String id;
  final String title;
  final String officialUrl;
  final String? postedDate;
  final String category;
  final String state;
  final String verified;
  final String? createdAt;

  Opportunity({
    required this.id,
    required this.title,
    required this.officialUrl,
    this.postedDate,
    required this.category,
    required this.state,
    required this.verified,
    this.createdAt,
  });

  /// Create from JSON map (API response)
  factory Opportunity.fromJson(Map<String, dynamic> json) {
    return Opportunity(
      id: json['id'] ?? '',
      title: json['title'] ?? '',
      officialUrl: json['officialUrl'] ?? '',
      postedDate: json['postedDate'],
      category: json['category'] ?? 'General',
      state: json['state'] ?? 'All India',
      verified: json['verified'] ?? 'unverified',
      createdAt: json['createdAt'],
    );
  }

  /// Convert to JSON map
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'title': title,
      'officialUrl': officialUrl,
      'postedDate': postedDate,
      'category': category,
      'state': state,
      'verified': verified,
      'createdAt': createdAt,
    };
  }

  /// Category display color
  int get categoryColor {
    switch (category.toUpperCase()) {
      case 'UPSC':
        return 0xFF6366F1; // Indigo
      case 'SSC':
        return 0xFF3B82F6; // Blue
      case 'BANKING':
        return 0xFF10B981; // Green
      case 'STATE':
        return 0xFFF59E0B; // Yellow
      default:
        return 0xFF94A3B8; // Gray
    }
  }
}
