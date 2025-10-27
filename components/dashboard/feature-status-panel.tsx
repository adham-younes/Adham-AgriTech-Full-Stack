"use client"

// ===========================================
// Adham AgriTech - Feature Status Panel
// ===========================================

import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, Clock, Zap, AlertCircle, Lock } from 'lucide-react';

interface Feature {
  id: string;
  name: string;
  description: string;
  status: 'production' | 'beta' | 'alpha' | 'development' | 'planned';
  category: string;
  isPremium?: boolean;
}

const mockFeatures: Feature[] = [
  {
    id: 'crop-monitoring',
    name: 'Crop Monitoring',
    description: 'Real-time monitoring of crop health and growth stages',
    status: 'production',
    category: 'core'
  },
  {
    id: 'satellite-imagery',
    name: 'Satellite Imagery',
    description: 'High-resolution satellite imagery for field analysis',
    status: 'beta',
    category: 'advanced'
  },
  {
    id: 'ai-assistant',
    name: 'AI Assistant',
    description: 'AI-powered agricultural advice and recommendations',
    status: 'production',
    category: 'experimental'
  },
  {
    id: 'weather-forecast',
    name: 'Weather Forecast',
    description: 'Advanced weather forecasting and alerts',
    status: 'production',
    category: 'core'
  },
  {
    id: 'soil-analysis',
    name: 'Soil Analysis',
    description: 'Comprehensive soil health analysis and recommendations',
    status: 'alpha',
    category: 'advanced'
  },
  {
    id: 'marketplace',
    name: 'Marketplace',
    description: 'Connect with buyers and sellers for agricultural products',
    status: 'development',
    category: 'premium',
    isPremium: true
  }
];

interface FeatureStatusPanelProps {
  className?: string;
}

export const FeatureStatusPanel: React.FC<FeatureStatusPanelProps> = ({
  className = ''
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const categories = [
    { id: 'all', label: 'All Features' },
    { id: 'core', label: 'Core Features' },
    { id: 'advanced', label: 'Advanced Features' },
    { id: 'experimental', label: 'Experimental' },
    { id: 'premium', label: 'Premium' }
  ];

  const statuses = [
    { id: 'all', label: 'All Status' },
    { id: 'production', label: 'Production Ready' },
    { id: 'beta', label: 'Beta Testing' },
    { id: 'alpha', label: 'Alpha Testing' },
    { id: 'development', label: 'In Development' },
    { id: 'planned', label: 'Planned' }
  ];

  const filteredFeatures = mockFeatures.filter(feature => {
    if (selectedCategory !== 'all' && feature.category !== selectedCategory) return false;
    if (selectedStatus !== 'all' && feature.status !== selectedStatus) return false;
    return true;
  });

  const stats = {
    total: mockFeatures.length,
    production: mockFeatures.filter(f => f.status === 'production').length,
    beta: mockFeatures.filter(f => f.status === 'beta').length,
    alpha: mockFeatures.filter(f => f.status === 'alpha').length,
    development: mockFeatures.filter(f => f.status === 'development').length,
    planned: mockFeatures.filter(f => f.status === 'planned').length
  };

  const getStatusIcon = (status: string) => {
  switch (status) {
    case 'production':
      return <Check className="h-4 w-4 text-green-500" />;
    case 'beta':
      return <Zap className="h-4 w-4 text-blue-500" />;
    case 'alpha':
      return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    case 'development':
      return <Clock className="h-4 w-4 text-orange-500" />;
    case 'planned':
      return <Clock className="h-4 w-4 text-gray-500" />;
    default:
      return <Clock className="h-4 w-4 text-gray-500" />;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'production':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'beta':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'alpha':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'development':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'planned':
      return 'bg-gray-100 text-gray-800 border-gray-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold">Platform Features</h2>
          <p className="text-gray-600">Track the development status of all platform features</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{stats.production}</div>
            <div className="text-sm text-green-600">Production</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.beta}</div>
            <div className="text-sm text-blue-600">Beta</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">{stats.alpha}</div>
            <div className="text-sm text-yellow-600">Alpha</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">{stats.development}</div>
            <div className="text-sm text-orange-600">Development</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-gray-600">{stats.planned}</div>
            <div className="text-sm text-gray-600">Planned</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">{stats.total}</div>
            <div className="text-sm text-purple-600">Total</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Category</label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          >
            {categories.map(category => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Status</label>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          >
            {statuses.map(status => (
              <option key={status.id} value={status.id}>
                {status.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Features List */}
      <div className="space-y-4">
        {filteredFeatures.map(feature => (
          <Card key={feature.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-lg font-semibold">{feature.name}</h3>
                  {feature.isPremium && (
                    <Badge variant="outline" className="border-purple-500 text-purple-600">
                      <Lock className="h-3 w-3 mr-1" />
                      Premium
                    </Badge>
                  )}
                </div>
                <p className="text-gray-600 mb-3">{feature.description}</p>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <span className="text-gray-500">Category:</span>
                    <span className="font-medium">{feature.category}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-gray-500">Status:</span>
                    <Badge className={getStatusColor(feature.status)}>
                      {getStatusIcon(feature.status)}
                      <span className="ml-1">{feature.status}</span>
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="ml-4">
                <Button variant="outline" size="sm">
                  View Details
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {filteredFeatures.length === 0 && (
        <Card className="p-8 text-center">
          <p className="text-gray-500">No features found matching the selected filters.</p>
        </Card>
      )}
    </div>
  );
};