/// API Service
///
/// Handles all HTTP communication with the Prarambh backend API.
/// Provides methods for fetching opportunities and managing user data.

import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/opportunity.dart';

class ApiService {
  // Change this to your backend URL
  static const String baseUrl = 'http://10.0.2.2:3000/api'; // Android emulator
  // static const String baseUrl = 'http://localhost:3000/api';   // iOS simulator

  static final http.Client _client = http.Client();

  /// Fetch all verified opportunities
  static Future<List<Opportunity>> getVerifiedOpportunities() async {
    try {
      final response = await _client.get(
        Uri.parse('$baseUrl/opportunities?verified=verified&limit=50'),
        headers: {'Content-Type': 'application/json'},
      ).timeout(const Duration(seconds: 15));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        final List<dynamic> items = data['data'] ?? [];
        return items.map((item) => Opportunity.fromJson(item)).toList();
      } else {
        throw Exception('Failed to load opportunities: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Network error: $e');
    }
  }

  /// Fetch all opportunities (with optional filters)
  static Future<List<Opportunity>> getOpportunities({
    String? category,
    String? state,
    int limit = 50,
  }) async {
    try {
      final queryParams = <String, String>{
        'verified': 'verified',
        'limit': limit.toString(),
      };
      if (category != null) queryParams['category'] = category;
      if (state != null) queryParams['state'] = state;

      final uri = Uri.parse('$baseUrl/opportunities').replace(queryParameters: queryParams);

      final response = await _client.get(
        uri,
        headers: {'Content-Type': 'application/json'},
      ).timeout(const Duration(seconds: 15));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        final List<dynamic> items = data['data'] ?? [];
        return items.map((item) => Opportunity.fromJson(item)).toList();
      } else {
        throw Exception('Failed to load: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Network error: $e');
    }
  }

  /// Register a new user
  static Future<Map<String, dynamic>> registerUser({
    required String name,
    required String email,
    String? fcmToken,
    List<String>? categories,
    List<String>? states,
  }) async {
    try {
      final response = await _client.post(
        Uri.parse('$baseUrl/users'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'name': name,
          'email': email,
          'fcmToken': fcmToken,
          'preferences': {
            'categories': categories ?? [],
            'states': states ?? ['All India'],
          },
        }),
      ).timeout(const Duration(seconds: 15));

      return json.decode(response.body);
    } catch (e) {
      throw Exception('Registration failed: $e');
    }
  }

  /// Update user preferences
  static Future<void> updatePreferences({
    required String userId,
    List<String>? categories,
    List<String>? states,
  }) async {
    try {
      await _client.put(
        Uri.parse('$baseUrl/users/$userId/preferences'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          if (categories != null) 'categories': categories,
          if (states != null) 'states': states,
        }),
      ).timeout(const Duration(seconds: 15));
    } catch (e) {
      throw Exception('Update failed: $e');
    }
  }
}
