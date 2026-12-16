'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import { Plus, Trash2, Upload } from 'lucide-react';
import {
  createAdminArticle,
  createAdminCmsPage,
  createAdminRedirect,
  deleteAdminArticle,
  deleteAdminCmsPage,
  deleteAdminRedirect,
  fetchAdminArticles,
  fetchAdminCmsPages,
  fetchAdminRedirects,
  fetchPublicCms,
  updateHomePageContent,
  updateSiteSetting,
  uploadMediaFile,
} from '@/services/api';
import { formatEnumLabel } from '@/lib/formatters';

export default function AdminCmsPage() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [settingsForm] = Form.useForm();
  const [homeForm] = Form.useForm();
  const [articleForm] = Form.useForm();
  const [pageForm] = Form.useForm();
  const [redirectForm] = Form.useForm();
  const [articleModalOpen, setArticleModalOpen] = useState(false);
  const [pageModalOpen, setPageModalOpen] = useState(false);
  const [redirectModalOpen, setRedirectModalOpen] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const { data: cmsData } = useQuery({
    queryKey: ['admin-cms-public'],
    queryFn: () => fetchPublicCms(),
  });

  const { data: articlesData, isLoading: loadingArticles } = useQuery({
    queryKey: ['admin-cms-articles'],
    queryFn: () => fetchAdminArticles(),
  });

  const { data: pagesData, isLoading: loadingPages } = useQuery({
    queryKey: ['admin-cms-pages'],
    queryFn: () => fetchAdminCmsPages(),
  });

  const { data: redirectsData, isLoading: loadingRedirects } = useQuery({
    queryKey: ['admin-cms-redirects'],
    queryFn: () => fetchAdminRedirects(),
  });

  useEffect(() => {
    if (cmsData?.data.siteSetting) {
      settingsForm.setFieldsValue(cmsData.data.siteSetting);
    }
    if (cmsData?.data.homePage) {
      homeForm.setFieldsValue(cmsData.data.homePage);
    }
  }, [cmsData, settingsForm, homeForm]);

  const saveSettingsMutation = useMutation({
    mutationFn: (v: Record<string, any>) => updateSiteSetting(v),
    onSuccess: () => {
      message.success('Site settings updated');
      queryClient.invalidateQueries({ queryKey: ['admin-cms-public'] });
    },
  });

  const saveHomeMutation = useMutation({
    mutationFn: (v: Record<string, any>) => updateHomePageContent(v),
    onSuccess: () => {
      message.success('Homepage CMS updated');
      queryClient.invalidateQueries({ queryKey: ['admin-cms-public'] });
    },
  });

  const createArticleMutation = useMutation({
    mutationFn: (v: Record<string, any>) => createAdminArticle(v),
    onSuccess: () => {
      message.success('Article published');
      queryClient.invalidateQueries({ queryKey: ['admin-cms-articles'] });
      setArticleModalOpen(false);
      articleForm.resetFields();
    },
  });

  const deleteArticleMutation = useMutation({
    mutationFn: (id: string) => deleteAdminArticle(id),
    onSuccess: () => {
      message.success('Article deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-cms-articles'] });
    },
  });

  const createPageMutation = useMutation({
    mutationFn: (v: Record<string, any>) => createAdminCmsPage(v),
    onSuccess: () => {
      message.success('CMS page created');
      queryClient.invalidateQueries({ queryKey: ['admin-cms-pages'] });
      setPageModalOpen(false);
      pageForm.resetFields();
    },
  });

  const deletePageMutation = useMutation({
    mutationFn: (id: string) => deleteAdminCmsPage(id),
    onSuccess: () => {
      message.success('CMS page deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-cms-pages'] });
    },
  });

  const createRedirectMutation = useMutation({
    mutationFn: (v: Record<string, any>) => createAdminRedirect(v),
    onSuccess: () => {
      message.success('Redirect rule saved');
      queryClient.invalidateQueries({ queryKey: ['admin-cms-redirects'] });
      setRedirectModalOpen(false);
      redirectForm.resetFields();
    },
  });

  const deleteRedirectMutation = useMutation({
    mutationFn: (id: string) => deleteAdminRedirect(id),
    onSuccess: () => {
      message.success('Redirect deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-cms-redirects'] });
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <Typography.Title level={3} className="!mb-0">
          Website CMS, Dynamic Pages & SEO Settings
        </Typography.Title>
        <Typography.Text type="secondary">
          Manage branding, WhatsApp concierge, homepage hero, buyer guides, dynamic pages, and redirects
        </Typography.Text>
      </div>

      <Card>
        <Tabs
          items={[
            {
              key: 'settings',
              label: 'Dealership Settings & Analytics',
              children: (
                <Form
                  form={settingsForm}
                  layout="vertical"
                  onFinish={(v) => saveSettingsMutation.mutate(v)}
                  className="max-w-2xl"
                >
                  <Form.Item
                    name="dealershipName"
                    label="Dealership Name"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                  <Form.Item name="tagline" label="Tagline">
                    <Input />
                  </Form.Item>
                  <Form.Item name="phone" label="Showroom Phone">
                    <Input />
                  </Form.Item>
                  <Form.Item name="whatsappNumber" label="WhatsApp Number (International digits)">
                    <Input placeholder="61290004500" />
                  </Form.Item>
                  <Form.Item name="smsNumber" label="SMS Support Number">
                    <Input placeholder="+61 423 840 130" />
                  </Form.Item>
                  <Form.Item name="supportHours" label="FAB Quick-Links Support Hours">
                    <Input placeholder="8 AM - 10 PM" />
                  </Form.Item>
                  <Form.Item name="googleMapsUrl" label="Google Maps Navigation URL">
                    <Input placeholder="https://maps.google.com/?q=..." />
                  </Form.Item>
                  <Form.Item name="email" label="Concierge Email">
                    <Input />
                  </Form.Item>
                  <Form.Item name="address" label="Showroom Address">
                    <Input.TextArea rows={2} />
                  </Form.Item>
                  <Form.Item name="defaultDepositAmount" label="Default Hold Deposit (AUD)">
                    <InputNumber min={100} className="!w-48" />
                  </Form.Item>
                  <Form.Item name="ga4MeasurementId" label="Google Analytics 4 ID (G-XXXX)">
                    <Input placeholder="G-XXXXXXXXXX" />
                  </Form.Item>
                  <Form.Item name="gtmContainerId" label="Google Tag Manager ID (GTM-XXXX)">
                    <Input placeholder="GTM-XXXXXXX" />
                  </Form.Item>
                  <Form.Item name="seoTitle" label="Default SEO Title">
                    <Input />
                  </Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={saveSettingsMutation.isPending}
                  >
                    Save Site Settings
                  </Button>
                </Form>
              ),
            },
            {
              key: 'homepage',
              label: 'Homepage Hero & Copy',
              children: (
                <Form
                  form={homeForm}
                  layout="vertical"
                  onFinish={(v) => saveHomeMutation.mutate(v)}
                  className="max-w-2xl"
                >
                  <Form.Item name="heroBadge" label="Hero Badge">
                    <Input />
                  </Form.Item>
                  <Form.Item name="heroTitle" label="Hero Headline">
                    <Input />
                  </Form.Item>
                  <Form.Item name="heroSubtitle" label="Hero Subtitle">
                    <Input.TextArea rows={3} />
                  </Form.Item>
                  <Form.Item name="heroImageUrl" label="Hero Background Image URL">
                    <Input />
                  </Form.Item>
                  <Form.Item name="aboutSectionTitle" label="About Section Headline">
                    <Input />
                  </Form.Item>
                  <Form.Item name="aboutSectionBody" label="About Section Copy">
                    <Input.TextArea rows={3} />
                  </Form.Item>
                  <Form.Item name="financingHeadline" label="Financing Banner Headline">
                    <Input />
                  </Form.Item>
                  <Form.Item name="financingBody" label="Financing Banner Copy">
                    <Input.TextArea rows={2} />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" loading={saveHomeMutation.isPending}>
                    Save Homepage Content
                  </Button>
                </Form>
              ),
            },
            {
              key: 'articles',
              label: 'Buyer Guides & Blog',
              children: (
                <div className="space-y-4">
                  <Button
                    type="primary"
                    icon={<Plus size={15} />}
                    onClick={() => setArticleModalOpen(true)}
                  >
                    New Buyer Guide
                  </Button>

                  <Table
                    loading={loadingArticles}
                    dataSource={articlesData?.data || []}
                    rowKey="documentId"
                    columns={[
                      { title: 'Title', dataIndex: 'title' },
                      { title: 'Slug', dataIndex: 'slug', render: (s: string) => `/blog/${s}` },
                      {
                        title: 'Category',
                        dataIndex: 'category',
                        render: (c: string) => <Tag>{formatEnumLabel(c)}</Tag>,
                      },
                      {
                        title: 'Status',
                        dataIndex: 'isPublished',
                        render: (p: boolean) => (
                          <Tag color={p ? 'green' : 'default'}>{p ? 'Published' : 'Draft'}</Tag>
                        ),
                      },
                      {
                        title: 'Action',
                        width: 80,
                        render: (_: any, r: any) => (
                          <Popconfirm
                            title="Delete article?"
                            onConfirm={() => deleteArticleMutation.mutate(r.documentId)}
                          >
                            <Button size="small" danger icon={<Trash2 size={14} />} />
                          </Popconfirm>
                        ),
                      },
                    ]}
                  />
                </div>
              ),
            },
            {
              key: 'pages',
              label: 'Dynamic CMS Pages',
              children: (
                <div className="space-y-4">
                  <Button
                    type="primary"
                    icon={<Plus size={15} />}
                    onClick={() => setPageModalOpen(true)}
                  >
                    New Dynamic Page
                  </Button>

                  <Table
                    loading={loadingPages}
                    dataSource={pagesData?.data || []}
                    rowKey="documentId"
                    columns={[
                      { title: 'Title', dataIndex: 'title' },
                      { title: 'Public URL', dataIndex: 'slug', render: (s: string) => `/p/${s}` },
                      {
                        title: 'Status',
                        dataIndex: 'isPublished',
                        render: (p: boolean) => (
                          <Tag color={p ? 'green' : 'default'}>{p ? 'Published' : 'Draft'}</Tag>
                        ),
                      },
                      {
                        title: 'Action',
                        width: 80,
                        render: (_: any, r: any) => (
                          <Popconfirm
                            title="Delete page?"
                            onConfirm={() => deletePageMutation.mutate(r.documentId)}
                          >
                            <Button size="small" danger icon={<Trash2 size={14} />} />
                          </Popconfirm>
                        ),
                      },
                    ]}
                  />
                </div>
              ),
            },
            {
              key: 'redirects',
              label: 'SEO Redirects',
              children: (
                <div className="space-y-4">
                  <Button
                    type="primary"
                    icon={<Plus size={15} />}
                    onClick={() => setRedirectModalOpen(true)}
                  >
                    Add Redirect Rule
                  </Button>

                  <Table
                    loading={loadingRedirects}
                    dataSource={redirectsData?.data || []}
                    rowKey="documentId"
                    columns={[
                      { title: 'Source Path', dataIndex: 'sourcePath' },
                      { title: 'Destination Path', dataIndex: 'destinationPath' },
                      {
                        title: 'Type',
                        dataIndex: 'permanent',
                        render: (p: boolean) => <Tag>{p ? '301 Permanent' : '302 Temporary'}</Tag>,
                      },
                      {
                        title: 'Action',
                        width: 80,
                        render: (_: any, r: any) => (
                          <Popconfirm
                            title="Delete redirect?"
                            onConfirm={() => deleteRedirectMutation.mutate(r.documentId)}
                          >
                            <Button size="small" danger icon={<Trash2 size={14} />} />
                          </Popconfirm>
                        ),
                      },
                    ]}
                  />
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* Buyer Guide Modal */}
      <Modal
        title="Create Buyer Guide Article"
        open={articleModalOpen}
        onCancel={() => setArticleModalOpen(false)}
        onOk={() => articleForm.submit()}
        confirmLoading={createArticleMutation.isPending}
      >
        <Form
          form={articleForm}
          layout="vertical"
          initialValues={{
            category: 'buying_guide',
            isPublished: true,
            publishedDate: new Date().toISOString().slice(0, 10),
          }}
          onFinish={(v) => createArticleMutation.mutate(v)}
        >
          <Form.Item name="title" label="Article Title" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="category" label="Category">
            <Select
              options={['buying_guide', 'maintenance', 'financing', 'news'].map((v) => ({
                value: v,
                label: formatEnumLabel(v),
              }))}
            />
          </Form.Item>
          <Space className="w-full" align="end">
            <Form.Item name="coverImageUrl" label="Cover Image URL" className="!flex-1">
              <Input placeholder="https://..." />
            </Form.Item>
            <Form.Item>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-semibold hover:bg-slate-50">
                <Upload size={13} />
                {uploadingCover ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingCover(true);
                    try {
                      const uploaded = await uploadMediaFile(file);
                      articleForm.setFieldValue('coverImageUrl', uploaded.url);
                      message.success('Cover image uploaded');
                    } finally {
                      setUploadingCover(false);
                    }
                  }}
                />
              </label>
            </Form.Item>
          </Space>
          <Form.Item name="excerpt" label="Excerpt">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="content" label="Body Content">
            <Input.TextArea rows={4} />
          </Form.Item>
          <Form.Item name="isPublished" label="Published" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      {/* Dynamic CMS Page Modal */}
      <Modal
        title="Create Dynamic CMS Page (/p/[slug])"
        open={pageModalOpen}
        onCancel={() => setPageModalOpen(false)}
        onOk={() => pageForm.submit()}
        confirmLoading={createPageMutation.isPending}
      >
        <Form
          form={pageForm}
          layout="vertical"
          initialValues={{ isPublished: true }}
          onFinish={(v) => createPageMutation.mutate(v)}
        >
          <Form.Item name="title" label="Page Title" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="heroBadge" label="Hero Badge">
            <Input placeholder="Showroom Promotion" />
          </Form.Item>
          <Form.Item name="heroTitle" label="Hero Headline">
            <Input />
          </Form.Item>
          <Form.Item name="heroSubtitle" label="Subtitle">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="body" label="Page Body">
            <Input.TextArea rows={4} />
          </Form.Item>
          <Form.Item name="seoTitle" label="SEO Meta Title">
            <Input />
          </Form.Item>
          <Form.Item name="isPublished" label="Published" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      {/* SEO Redirect Modal */}
      <Modal
        title="Add SEO URL Redirect"
        open={redirectModalOpen}
        onCancel={() => setRedirectModalOpen(false)}
        onOk={() => redirectForm.submit()}
        confirmLoading={createRedirectMutation.isPending}
      >
        <Form
          form={redirectForm}
          layout="vertical"
          initialValues={{ permanent: true, isActive: true }}
          onFinish={(v) => createRedirectMutation.mutate(v)}
        >
          <Form.Item name="sourcePath" label="Source Path" rules={[{ required: true }]}>
            <Input placeholder="/old-inventory" />
          </Form.Item>
          <Form.Item name="destinationPath" label="Destination Path" rules={[{ required: true }]}>
            <Input placeholder="/vehicles" />
          </Form.Item>
          <Form.Item name="permanent" label="301 Permanent Redirect" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
