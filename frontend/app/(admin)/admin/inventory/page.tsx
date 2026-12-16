'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Button,
  Card,
  Col,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import { Edit, Film, History, Image as ImageIcon, Plus, Search, Star, Trash2, Upload } from 'lucide-react';
import {
  createAdminVehicle,
  deleteAdminVehicle,
  fetchAdminVehicles,
  updateAdminVehicle,
  uploadMediaFile,
} from '@/services/api';
import { useAdminAuth } from '@/features/admin/AdminAuthContext';
import { formatCurrency, formatEnumLabel, formatMileage } from '@/lib/formatters';
import type { Vehicle, VehicleVideo } from '@/types/dealership';

const STATUS_COLORS: Record<string, string> = {
  available: 'green',
  reserved: 'gold',
  sold: 'blue',
  delivered: 'cyan',
  in_prep: 'purple',
  draft: 'default',
  archived: 'default',
};

export default function AdminInventoryPage() {
  const { message } = App.useApp();
  const { hasRole } = useAdminAuth();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [historyVehicle, setHistoryVehicle] = useState<Vehicle | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  // Categorized gallery state managed alongside Ant Design form
  const [exteriorImages, setExteriorImages] = useState<string[]>([]);
  const [interiorImages, setInteriorImages] = useState<string[]>([]);
  const [videos, setVideos] = useState<VehicleVideo[]>([]);
  const [newExtUrl, setNewExtUrl] = useState('');
  const [newIntUrl, setNewIntUrl] = useState('');

  const [form] = Form.useForm();
  const canEdit = hasRole(['owner', 'inventory_manager']);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-vehicles', statusFilter, search],
    queryFn: () =>
      fetchAdminVehicles({
        ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
        ...(search ? { search } : {}),
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (values: Record<string, any>) => {
      const cleanedExt = exteriorImages.map((u) => u.trim()).filter(Boolean);
      const cleanedInt = interiorImages.map((u) => u.trim()).filter(Boolean);
      const cleanedVideos = videos
        .filter((v) => v.title.trim() && v.url.trim())
        .map((v) => ({
          title: v.title.trim(),
          url: v.url.trim(),
          ...(v.thumbnailUrl?.trim() ? { thumbnailUrl: v.thumbnailUrl.trim() } : {}),
        }));

      const primaryImg = values.primaryImageUrl?.trim() || cleanedExt[0] || '';
      const payload: Record<string, any> = {
        ...values,
        primaryImageUrl: primaryImg,
        exteriorImages: cleanedExt,
        interiorImages: cleanedInt,
        galleryUrls: Array.from(new Set([primaryImg, ...cleanedExt, ...cleanedInt].filter(Boolean))),
        videos: cleanedVideos,
        features:
          typeof values.featuresText === 'string'
            ? values.featuresText
                .split(',')
                .map((s: string) => s.trim())
                .filter(Boolean)
            : [],
      };
      delete payload.featuresText;
      return editing
        ? updateAdminVehicle(editing.documentId, payload)
        : createAdminVehicle(payload);
    },
    onSuccess: () => {
      message.success(editing ? 'Vehicle updated' : 'Vehicle added to inventory');
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['admin-reports-overview'] });
      setDrawerOpen(false);
      setEditing(null);
      form.resetFields();
    },
    onError: (err: any) => message.error(err?.message || 'Failed to save vehicle'),
  });

  const deleteMutation = useMutation({
    mutationFn: (documentId: string) => deleteAdminVehicle(documentId),
    onSuccess: () => {
      message.success('Vehicle removed');
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
    },
    onError: (err: any) => message.error(err?.message || 'Cannot delete vehicle'),
  });

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      status: 'in_prep',
      fuelType: 'petrol',
      transmission: 'automatic',
      drivetrain: 'awd',
      bodyType: 'suv',
      condition: 'certified_pre_owned',
      reservationDepositAmount: 500,
      isFeatured: false,
      location: 'Burwood Flagship Showroom',
    });
    setExteriorImages([]);
    setInteriorImages([]);
    setVideos([]);
    setDrawerOpen(true);
  };

  const openEdit = (vehicle: Vehicle) => {
    setEditing(vehicle);
    form.setFieldsValue({
      ...vehicle,
      featuresText: Array.isArray(vehicle.features) ? vehicle.features.join(', ') : '',
    });
    const fallbackExt = Array.from(
      new Set([vehicle.primaryImageUrl, ...(vehicle.galleryUrls || [])].filter((x): x is string => Boolean(x)))
    );
    setExteriorImages(
      Array.isArray(vehicle.exteriorImages) && vehicle.exteriorImages.length > 0
        ? vehicle.exteriorImages
        : fallbackExt
    );
    setInteriorImages(Array.isArray(vehicle.interiorImages) ? vehicle.interiorImages : []);
    setVideos(Array.isArray(vehicle.videos) ? vehicle.videos : []);
    setDrawerOpen(true);
  };

  const handleMultiUpload = async (
    files: FileList | null,
    target: 'exterior' | 'interior'
  ) => {
    if (!files || files.length === 0) return;
    setUploadingKey(target);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadMediaFile(file);
        urls.push(res.url);
      }
      if (target === 'exterior') {
        setExteriorImages((prev) => [...prev, ...urls]);
        if (!form.getFieldValue('primaryImageUrl') && urls[0]) {
          form.setFieldValue('primaryImageUrl', urls[0]);
        }
      } else {
        setInteriorImages((prev) => [...prev, ...urls]);
      }
      message.success(`Uploaded ${urls.length} ${target} image(s)`);
    } catch (err: any) {
      message.error(err?.message || 'Upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Typography.Title level={3} className="!mb-0">
            Vehicle Inventory & Acquisition Costs
          </Typography.Title>
          <Typography.Text type="secondary">
            Manage showroom stock, acquisition pricing, exterior/interior galleries, and titled videos
          </Typography.Text>
        </div>
        {canEdit && (
          <Button type="primary" icon={<Plus size={16} />} onClick={openCreate}>
            Add Vehicle
          </Button>
        )}
      </div>

      <Card>
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <Input
            prefix={<Search size={15} className="text-slate-400" />}
            placeholder="Search by title, stock #, VIN, make..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sm:max-w-xs"
            allowClear
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            className="w-44"
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'available', label: 'Available' },
              { value: 'reserved', label: 'Reserved' },
              { value: 'in_prep', label: 'In Prep' },
              { value: 'sold', label: 'Sold' },
              { value: 'delivered', label: 'Delivered' },
              { value: 'draft', label: 'Draft' },
              { value: 'archived', label: 'Archived' },
            ]}
          />
        </div>

        <Table
          loading={isLoading}
          dataSource={data?.data || []}
          rowKey="documentId"
          scroll={{ x: 1150 }}
          columns={[
            {
              title: 'Stock #',
              dataIndex: 'stockNumber',
              width: 130,
              render: (v: string) => <span className="font-mono font-semibold">{v}</span>,
            },
            {
              title: 'Vehicle',
              render: (_: any, r: Vehicle) => (
                <div>
                  <div className="font-semibold text-slate-900">{r.title}</div>
                  <div className="text-xs text-slate-500">
                    VIN: {r.vin} • {formatMileage(r.mileage)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Ext: {r.exteriorImages?.length ?? 0} • Int: {r.interiorImages?.length ?? 0} •
                    Videos: {r.videos?.length ?? 0}
                  </div>
                </div>
              ),
            },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (s: string) => (
                <Tag color={STATUS_COLORS[s] || 'default'}>{formatEnumLabel(s)}</Tag>
              ),
            },
            {
              title: 'Asking Price',
              dataIndex: 'price',
              align: 'right',
              render: (v: number) => <span className="font-semibold">{formatCurrency(v)}</span>,
            },
            {
              title: 'Acquisition',
              dataIndex: 'acquisitionCost',
              align: 'right',
              render: (v: number) => formatCurrency(v),
            },
            {
              title: 'Expenses',
              dataIndex: 'totalExpenses',
              align: 'right',
              render: (v: number) => formatCurrency(v),
            },
            {
              title: 'Est. / Real Profit',
              align: 'right',
              render: (_: any, r: Vehicle) => {
                const gp = r.profitSummary?.grossProfit ?? 0;
                return (
                  <span className={gp >= 0 ? 'font-bold text-emerald-700' : 'font-bold text-red-600'}>
                    {formatCurrency(gp)} ({r.profitSummary?.profitMarginPercent ?? 0}%)
                  </span>
                );
              },
            },
            {
              title: 'Actions',
              width: 140,
              render: (_: any, r: Vehicle) => (
                <Space>
                  <Button
                    size="small"
                    title="Status History"
                    icon={<History size={14} />}
                    onClick={() => setHistoryVehicle(r)}
                  />
                  {canEdit && (
                    <Button size="small" icon={<Edit size={14} />} onClick={() => openEdit(r)} />
                  )}
                  {canEdit && (
                    <Popconfirm
                      title="Delete this vehicle?"
                      onConfirm={() => deleteMutation.mutate(r.documentId)}
                    >
                      <Button size="small" danger icon={<Trash2 size={14} />} />
                    </Popconfirm>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Drawer
        title={editing ? `Edit Vehicle: ${editing.stockNumber}` : 'Add Company-Owned Vehicle'}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={780}
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" loading={saveMutation.isPending} onClick={() => form.submit()}>
              Save Vehicle
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical" onFinish={(v) => saveMutation.mutate(v)}>
          <Tabs
            items={[
              {
                key: 'details',
                label: 'Specs & Acquisition Costs',
                children: (
                  <>
                    <Row gutter={12}>
                      <Col span={16}>
                        <Form.Item name="title" label="Listing Title" rules={[{ required: true }]}>
                          <Input placeholder="2024 Porsche Macan S AWD" />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item
                          name="stockNumber"
                          label="Stock Number"
                          rules={[{ required: true }]}
                        >
                          <Input placeholder="APX-2026-009" />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Row gutter={12}>
                      <Col span={8}>
                        <Form.Item name="make" label="Make" rules={[{ required: true }]}>
                          <Input placeholder="Porsche" />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="model" label="Model" rules={[{ required: true }]}>
                          <Input placeholder="Macan" />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="trim" label="Trim / Variant">
                          <Input placeholder="S Twin-Turbo" />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Row gutter={12}>
                      <Col span={12}>
                        <Form.Item name="vin" label="VIN" rules={[{ required: true }]}>
                          <Input placeholder="WP1ZZZ95ZPLB40999" />
                        </Form.Item>
                      </Col>
                      <Col span={6}>
                        <Form.Item name="year" label="Year" rules={[{ required: true }]}>
                          <InputNumber className="!w-full" min={1990} max={2030} />
                        </Form.Item>
                      </Col>
                      <Col span={6}>
                        <Form.Item name="mileage" label="Mileage (km)" rules={[{ required: true }]}>
                          <InputNumber className="!w-full" min={0} />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Row gutter={12}>
                      <Col span={8}>
                        <Form.Item name="status" label="Showroom Status" rules={[{ required: true }]}>
                          <Select
                            options={[
                              { value: 'draft', label: 'Draft' },
                              { value: 'in_prep', label: 'In Prep' },
                              { value: 'available', label: 'Available' },
                              { value: 'reserved', label: 'Reserved' },
                              { value: 'sold', label: 'Sold' },
                              { value: 'delivered', label: 'Delivered' },
                              { value: 'archived', label: 'Archived' },
                            ]}
                          />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item
                          name="price"
                          label="Asking Price (AUD)"
                          rules={[{ required: true }]}
                        >
                          <InputNumber className="!w-full" min={0} />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="originalPrice" label="Was / MSRP Price">
                          <InputNumber className="!w-full" min={0} />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Row gutter={12}>
                      <Col span={8}>
                        <Form.Item name="fuelType" label="Fuel Type" rules={[{ required: true }]}>
                          <Select
                            options={[
                              'petrol',
                              'diesel',
                              'hybrid',
                              'plug_in_hybrid',
                              'electric',
                              'other',
                            ].map((v) => ({ value: v, label: formatEnumLabel(v) }))}
                          />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item
                          name="transmission"
                          label="Transmission"
                          rules={[{ required: true }]}
                        >
                          <Select
                            options={['automatic', 'manual', 'cvt', 'dct'].map((v) => ({
                              value: v,
                              label: formatEnumLabel(v),
                            }))}
                          />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="bodyType" label="Body Type" rules={[{ required: true }]}>
                          <Select
                            options={[
                              'suv',
                              'sedan',
                              'hatchback',
                              'coupe',
                              'convertible',
                              'wagon',
                              'pickup',
                              'van',
                            ].map((v) => ({ value: v, label: formatEnumLabel(v) }))}
                          />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Row gutter={12}>
                      <Col span={8}>
                        <Form.Item name="drivetrain" label="Drivetrain">
                          <Select
                            options={['fwd', 'rwd', 'awd', 'four_wd'].map((v) => ({
                              value: v,
                              label: formatEnumLabel(v),
                            }))}
                          />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="seats" label="Seats">
                          <InputNumber className="!w-full" min={1} max={12} />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item
                          name="isFeatured"
                          label="Featured on Home"
                          valuePropName="checked"
                        >
                          <Switch />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Row gutter={12}>
                      <Col span={8}>
                        <Form.Item name="acquisitionCost" label="Acquisition Cost (Private)">
                          <InputNumber className="!w-full" min={0} />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="acquisitionDate" label="Acquisition Date">
                          <Input type="date" />
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item name="acquisitionSource" label="Acquisition Source">
                          <Input placeholder="Auction / Trade-in / Direct" />
                        </Form.Item>
                      </Col>
                    </Row>

                    <Form.Item name="shortDescription" label="Short Summary">
                      <Input.TextArea rows={2} />
                    </Form.Item>
                    <Form.Item name="featuresText" label="Features (comma-separated)">
                      <Input placeholder="Panoramic Roof, Adaptive Cruise, 360 Camera" />
                    </Form.Item>
                  </>
                ),
              },
              {
                key: 'media',
                label: `Gallery & Videos (${exteriorImages.length + interiorImages.length} photos, ${videos.length} videos)`,
                children: (
                  <div className="space-y-6">
                    <Form.Item name="primaryImageUrl" label="Primary Card Cover Image URL">
                      <Input placeholder="https://... (auto-filled when you click Star on an exterior photo)" />
                    </Form.Item>

                    {/* EXTERIOR GALLERY */}
                    <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-slate-900">
                          <ImageIcon size={16} className="text-emerald-600" />
                          Exterior Photos ({exteriorImages.length})
                        </div>
                        <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700">
                          <Upload size={13} />
                          {uploadingKey === 'exterior' ? 'Uploading...' : 'Upload Exterior Photos'}
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            disabled={Boolean(uploadingKey)}
                            onChange={(e) => handleMultiUpload(e.target.files, 'exterior')}
                          />
                        </label>
                      </div>

                      <Space.Compact className="w-full">
                        <Input
                          value={newExtUrl}
                          onChange={(e) => setNewExtUrl(e.target.value)}
                          placeholder="Or paste exterior image URL..."
                        />
                        <Button
                          onClick={() => {
                            if (!newExtUrl.trim()) return;
                            setExteriorImages((p) => [...p, newExtUrl.trim()]);
                            if (!form.getFieldValue('primaryImageUrl')) {
                              form.setFieldValue('primaryImageUrl', newExtUrl.trim());
                            }
                            setNewExtUrl('');
                          }}
                        >
                          Add URL
                        </Button>
                      </Space.Compact>

                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {exteriorImages.map((url, idx) => (
                          <div
                            key={`${url}-${idx}`}
                            className="relative rounded-lg border border-slate-200 bg-white overflow-hidden"
                          >
                            <img src={url} alt="" className="h-20 w-full object-cover" />
                            <div className="flex justify-between items-center p-1 bg-white border-t">
                              <Button
                                size="small"
                                type="text"
                                title="Set as Primary Cover"
                                icon={<Star size={12} />}
                                onClick={() => {
                                  form.setFieldValue('primaryImageUrl', url);
                                  message.success('Primary image updated');
                                }}
                              />
                              <Button
                                size="small"
                                danger
                                type="text"
                                icon={<Trash2 size={12} />}
                                onClick={() =>
                                  setExteriorImages((p) => p.filter((_, i) => i !== idx))
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* INTERIOR GALLERY */}
                    <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-slate-900">
                          <ImageIcon size={16} className="text-blue-600" />
                          Interior Photos ({interiorImages.length})
                        </div>
                        <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800">
                          <Upload size={13} />
                          {uploadingKey === 'interior' ? 'Uploading...' : 'Upload Interior Photos'}
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            disabled={Boolean(uploadingKey)}
                            onChange={(e) => handleMultiUpload(e.target.files, 'interior')}
                          />
                        </label>
                      </div>

                      <Space.Compact className="w-full">
                        <Input
                          value={newIntUrl}
                          onChange={(e) => setNewIntUrl(e.target.value)}
                          placeholder="Or paste interior image URL..."
                        />
                        <Button
                          onClick={() => {
                            if (!newIntUrl.trim()) return;
                            setInteriorImages((p) => [...p, newIntUrl.trim()]);
                            setNewIntUrl('');
                          }}
                        >
                          Add URL
                        </Button>
                      </Space.Compact>

                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {interiorImages.map((url, idx) => (
                          <div
                            key={`${url}-${idx}`}
                            className="relative rounded-lg border border-slate-200 bg-white overflow-hidden"
                          >
                            <img src={url} alt="" className="h-20 w-full object-cover" />
                            <div className="flex justify-end p-1 bg-white border-t">
                              <Button
                                size="small"
                                danger
                                type="text"
                                icon={<Trash2 size={12} />}
                                onClick={() =>
                                  setInteriorImages((p) => p.filter((_, i) => i !== idx))
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* TITLED VIDEOS */}
                    <Divider className="!my-2" />
                    <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-semibold text-slate-900">
                          <Film size={16} className="text-amber-600" />
                          Titled Walkthrough Videos ({videos.length})
                        </div>
                        <Button
                          size="small"
                          icon={<Plus size={14} />}
                          onClick={() =>
                            setVideos((p) => [
                              ...p,
                              { title: 'Walkaround 360', url: '', thumbnailUrl: '' },
                            ])
                          }
                        >
                          Add Video
                        </Button>
                      </div>

                      {videos.map((vid, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Input
                              value={vid.title}
                              onChange={(e) =>
                                setVideos((p) =>
                                  p.map((item, i) =>
                                    i === idx ? { ...item, title: e.target.value } : item
                                  )
                                )
                              }
                              placeholder="Video Title (e.g. Walkaround 360, Inside Front, Engine Bay & Tyres)"
                            />
                            <Button
                              size="small"
                              danger
                              icon={<Trash2 size={14} />}
                              onClick={() => setVideos((p) => p.filter((_, i) => i !== idx))}
                            />
                          </div>

                          <Space.Compact className="w-full">
                            <Input
                              value={vid.url}
                              onChange={(e) =>
                                setVideos((p) =>
                                  p.map((item, i) =>
                                    i === idx ? { ...item, url: e.target.value } : item
                                  )
                                )
                              }
                              placeholder="Video URL (MP4 / YouTube / Vimeo) or upload..."
                            />
                            <label className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold hover:bg-slate-100">
                              <Upload size={12} />
                              {uploadingKey === `vid-${idx}` ? '...' : 'Video'}
                              <input
                                type="file"
                                accept="video/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  setUploadingKey(`vid-${idx}`);
                                  try {
                                    const res = await uploadMediaFile(f);
                                    setVideos((p) =>
                                      p.map((item, i) =>
                                        i === idx ? { ...item, url: res.url } : item
                                      )
                                    );
                                    message.success('Video uploaded');
                                  } finally {
                                    setUploadingKey(null);
                                  }
                                }}
                              />
                            </label>
                          </Space.Compact>

                          <Space.Compact className="w-full">
                            <Input
                              value={vid.thumbnailUrl || ''}
                              onChange={(e) =>
                                setVideos((p) =>
                                  p.map((item, i) =>
                                    i === idx ? { ...item, thumbnailUrl: e.target.value } : item
                                  )
                                )
                              }
                              placeholder="Poster Thumbnail Image URL (optional) or upload..."
                            />
                            <label className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold hover:bg-slate-100">
                              <Upload size={12} />
                              {uploadingKey === `thumb-${idx}` ? '...' : 'Poster'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  setUploadingKey(`thumb-${idx}`);
                                  try {
                                    const res = await uploadMediaFile(f);
                                    setVideos((p) =>
                                      p.map((item, i) =>
                                        i === idx ? { ...item, thumbnailUrl: res.url } : item
                                      )
                                    );
                                    message.success('Poster uploaded');
                                  } finally {
                                    setUploadingKey(null);
                                  }
                                }}
                              />
                            </label>
                          </Space.Compact>
                        </div>
                      ))}
                    </div>
                  </div>
                ),
              },
            ]}
          />
        </Form>
      </Drawer>

      <Drawer
        title={`Lifecycle Status History — ${historyVehicle?.stockNumber || ''}`}
        open={Boolean(historyVehicle)}
        onClose={() => setHistoryVehicle(null)}
        width={480}
      >
        <div className="space-y-3">
          {(historyVehicle?.statusHistory || []).length === 0 ? (
            <p className="text-sm text-slate-500">
              No status transitions recorded yet for this vehicle.
            </p>
          ) : (
            (historyVehicle?.statusHistory || []).map((entry, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    {entry.fromStatus ? `${formatEnumLabel(entry.fromStatus)} → ` : ''}
                    {formatEnumLabel(entry.toStatus)}
                  </span>
                  <span className="text-slate-500">
                    {new Date(entry.changedAt).toLocaleString()}
                  </span>
                </div>
                <div className="text-slate-600">By: {entry.changedBy}</div>
                {entry.note && <div className="text-slate-500 italic">{entry.note}</div>}
              </div>
            ))
          )}
        </div>
      </Drawer>
    </div>
  );
}
