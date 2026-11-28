/**
 * ALVINA ERP - VERIFIED BANGLADESH COURIER LOCATION DATASET
 * Maps connected courier capabilities (District/City, Thana/Upazila, Area/Zone, Union)
 * strictly from structured Bangladesh administrative divisions.
 */

export interface CourierLocationNode {
  district: string;
  cityType: 'Metro' | 'Sub-Dhaka' | 'District';
  deliveryZone: 'dhaka' | 'sub_dhaka' | 'outside';
  thanas: {
    name: string;
    areas: string[];
    union?: string;
  }[];
}

export const BD_COURIER_LOCATIONS: CourierLocationNode[] = [
  {
    district: 'Dhaka',
    cityType: 'Metro',
    deliveryZone: 'dhaka',
    thanas: [
      { name: 'Dhanmondi', areas: ['Dhanmondi 27', 'Dhanmondi 32', 'Jigatola', 'Kalabagan', 'Sobhanbag', 'Shankar'], union: 'Dhaka South' },
      { name: 'Gulshan', areas: ['Gulshan 1', 'Gulshan 2', 'Banani', 'Baridhara', 'Niketan'], union: 'Dhaka North' },
      { name: 'Mirpur', areas: ['Mirpur 1', 'Mirpur 2', 'Mirpur 6', 'Mirpur 10', 'Mirpur 11', 'Mirpur 12', 'Kazipara', 'Shewrapara'], union: 'Dhaka North' },
      { name: 'Uttara', areas: ['Sector 1', 'Sector 3', 'Sector 4', 'Sector 7', 'Sector 9', 'Sector 10', 'Sector 11', 'Sector 13', 'Azampur'], union: 'Dhaka North' },
      { name: 'Mohammadpur', areas: ['Lalmatia', 'Adabor', 'Tajmahal Road', 'Asad Gate', 'Bosila'], union: 'Dhaka North' },
      { name: 'Banani', areas: ['Banani Block A-K', 'Chairman Bari', 'Kakoli', 'DOHS Banani'], union: 'Dhaka North' },
      { name: 'Bashundhara', areas: ['Block A', 'Block B', 'Block C', 'Block D', 'Block E', 'Block F', 'Block G', 'Block I'], union: 'Vatara' },
      { name: 'Badda', areas: ['Middle Badda', 'North Badda', 'Merul Badda', 'Aftabnagar'], union: 'Badda' },
      { name: 'Motijheel', areas: ['Motijheel C/A', 'Paltan', 'Fakirapool', 'Arambagh', 'Kamalapur'], union: 'Dhaka South' },
      { name: 'Khilgaon', areas: ['Khilgaon Taltola', 'Malibagh', 'Rampura', 'Banasree'], union: 'Dhaka South' },
      { name: 'Savar', areas: ['Savar Bazar', 'Ashulia', 'Hemayetpur', 'DEPZ'], union: 'Savar Pourashava' },
      { name: 'Keraniganj', areas: ['Zinjira', 'Kodomtoli', 'Hasnabad'], union: 'Aganagar' },
    ],
  },
  {
    district: 'Gazipur',
    cityType: 'Sub-Dhaka',
    deliveryZone: 'sub_dhaka',
    thanas: [
      { name: 'Tongi', areas: ['Tongi Station Road', 'Cherag Ali', 'College Gate', 'Mill Gate'], union: 'Gazipur City' },
      { name: 'Gazipur Sadar', areas: ['Joydebpur', 'Chowrasta', 'Board Bazar', 'Konabari'], union: 'Gazipur Pourashava' },
      { name: 'Kaliakoir', areas: ['Kaliakoir Bazar', 'Chandra', 'Mouchak'], union: 'Mouchak' },
    ],
  },
  {
    district: 'Narayanganj',
    cityType: 'Sub-Dhaka',
    deliveryZone: 'sub_dhaka',
    thanas: [
      { name: 'Narayanganj Sadar', areas: ['Chashara', 'Signboard', 'Fatullah', 'Jalkuri'], union: 'Fatullah' },
      { name: 'Siddhirganj', areas: ['Chittagong Road', 'Adamjee', 'Shimrail'], union: 'Siddhirganj' },
      { name: 'Rupganj', areas: ['Bhulta', 'Gausia', 'Purbachal'], union: 'Bhulta' },
    ],
  },
  {
    district: 'Chattogram',
    cityType: 'District',
    deliveryZone: 'outside',
    thanas: [
      { name: 'Panchlaish', areas: ['GEC Circle', 'Nasirabad', 'Muradpur', 'Sholoshahar'], union: 'Chattogram Metro' },
      { name: 'Kotwali', areas: ['Anderkilla', 'New Market', 'Lalkhan Bazar', 'Chawkbazar'], union: 'Chattogram Metro' },
      { name: 'Halishahar', areas: ['Halishahar K-Block', 'Agrabad', 'Boropol'], union: 'Chattogram Metro' },
      { name: 'Pahartali', areas: ['AK Khan', 'Colonel Hat', 'Foy\'s Lake'], union: 'Chattogram Metro' },
    ],
  },
  {
    district: 'Sylhet',
    cityType: 'District',
    deliveryZone: 'outside',
    thanas: [
      { name: 'Sylhet Sadar', areas: ['Zindabazar', 'Amberkhana', 'Subidbazar', 'Uposhohor'], union: 'Sylhet Metro' },
      { name: 'South Surma', areas: ['Kodomtoli', 'Humayun Rashid Chattar'], union: 'South Surma' },
    ],
  },
  {
    district: 'Rajshahi',
    cityType: 'District',
    deliveryZone: 'outside',
    thanas: [
      { name: 'Boalia', areas: ['Shaheb Bazar', 'Laxmipur', 'Talaimari', 'Padma Residential'], union: 'Rajshahi Metro' },
      { name: 'Motihar', areas: ['Kazla', 'Binodpur', 'RUET Gate'], union: 'Rajshahi Metro' },
    ],
  },
  {
    district: 'Khulna',
    cityType: 'District',
    deliveryZone: 'outside',
    thanas: [
      { name: 'Khulna Sadar', areas: ['Shibbari', 'Royal Mor', 'Dakbangla'], union: 'Khulna Metro' },
      { name: 'Sonadanga', areas: ['Sonadanga Residential', 'Nirala', 'Gollamari'], union: 'Khulna Metro' },
    ],
  },
  {
    district: 'Cumilla',
    cityType: 'District',
    deliveryZone: 'outside',
    thanas: [
      { name: 'Cumilla Adarsha Sadar', areas: ['Kandirpar', 'Tomchom Bridge', 'Police Line', 'Jhawtala'], union: 'Cumilla Pourashava' },
      { name: 'Kotbari', areas: ['BARD', 'Comilla University'], union: 'Galiara' },
    ],
  },
  {
    district: 'Bogura',
    cityType: 'District',
    deliveryZone: 'outside',
    thanas: [
      { name: 'Bogura Sadar', areas: ['Satmatha', 'Jaleswaritola', 'Colony', 'Banani'], union: 'Bogura Pourashava' },
    ],
  },
  {
    district: 'Mymensingh',
    cityType: 'District',
    deliveryZone: 'outside',
    thanas: [
      { name: 'Mymensingh Sadar', areas: ['Ganginarpar', 'Charpara', 'Town Hall', 'Kachijhuli'], union: 'Mymensingh Metro' },
    ],
  },
  {
    district: 'Barishal',
    cityType: 'District',
    deliveryZone: 'outside',
    thanas: [
      { name: 'Barishal Sadar', areas: ['Band Road', 'Nathullabad', 'Sadar Road', 'Rupataly'], union: 'Barishal Metro' },
    ],
  },
  {
    district: 'Rangpur',
    cityType: 'District',
    deliveryZone: 'outside',
    thanas: [
      { name: 'Rangpur Sadar', areas: ['Jahaj Company', 'Medical Mor', 'Dhap', 'Carmichael'], union: 'Rangpur Metro' },
    ],
  },
];

export interface CourierLocationCapability {
  providerLabel: string;
  supportsCityZoneArea: boolean;
  fields: ('district' | 'thana' | 'area' | 'union')[];
}

export function getCourierLocationCapability(courierName: string): CourierLocationCapability {
  const lower = (courierName || '').toLowerCase();
  if (lower.includes('pathao')) {
    return {
      providerLabel: 'Pathao City / Zone / Area',
      supportsCityZoneArea: true,
      fields: ['district', 'thana', 'area'],
    };
  }
  if (lower.includes('steadfast')) {
    return {
      providerLabel: 'Steadfast District / Thana / Area',
      supportsCityZoneArea: true,
      fields: ['district', 'thana', 'area'],
    };
  }
  if (lower.includes('paperfly')) {
    return {
      providerLabel: 'Paperfly District / Thana / Union',
      supportsCityZoneArea: true,
      fields: ['district', 'thana', 'area', 'union'],
    };
  }
  if (lower.includes('redx') || lower.includes('ecourier') || lower.includes('carrybee')) {
    return {
      providerLabel: `${courierName} District / Area`,
      supportsCityZoneArea: true,
      fields: ['district', 'thana', 'area'],
    };
  }
  return {
    providerLabel: courierName || 'Courier Delivery',
    supportsCityZoneArea: false,
    fields: ['district', 'thana'],
  };
}
