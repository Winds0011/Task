import { PrismaClient, LeadTag, EmailProvider, CampaignStatus, EmailStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash('password123', 12);

  const user = await prisma.user.upsert({
    where: { email: 'demo@crm.io' },
    update: {},
    create: {
      email: 'demo@crm.io',
      password: hash,
      name: 'Demo User',
    },
  });

  const project = await prisma.project.create({
    data: {
      name: 'SaaS Outreach Q1',
      description: 'Lead generation for SaaS companies',
      color: '#6366f1',
      userId: user.id,
    },
  });

  const account = await prisma.emailAccount.create({
    data: {
      emailAddress: 'demo@gmail.com',
      provider: EmailProvider.gmail,
      displayName: 'Demo Gmail',
      userId: user.id,
    },
  });

  const tags: LeadTag[] = ['hot', 'cold', 'follow_up', 'prospect', 'customer'];
  const companies = ['Acme Corp', 'TechVentures', 'CloudSoft', 'DataPeak', 'NexusAI'];

  for (let i = 0; i < 15; i++) {
    const lead = await prisma.lead.create({
      data: {
        name: `Contact ${i + 1}`,
        company: companies[i % companies.length],
        email: `contact${i + 1}@example.com`,
        phone: `+1-555-${String(1000 + i).padStart(4, '0')}`,
        notes: 'Interested in enterprise plan',
        tag: tags[i % tags.length],
        userId: user.id,
      },
    });
    await prisma.projectLead.create({
      data: { projectId: project.id, leadId: lead.id },
    });
  }

  const campaign = await prisma.campaign.create({
    data: {
      name: 'Cold Outreach Jan 2025',
      subject: 'Quick question about {{company}}',
      body: 'Hi {{name}},\n\nI noticed that {{company}} is...',
      status: CampaignStatus.active,
      projectId: project.id,
      emailAccountId: account.id,
      userId: user.id,
    },
  });

  const statuses: EmailStatus[] = ['sent', 'opened', 'replied', 'no_response', 'deal_closed', 'rejected'];
  const leads = await prisma.lead.findMany({ where: { userId: user.id }, take: 10 });

  for (let i = 0; i < leads.length; i++) {
    const sentAt = new Date(Date.now() - (i + 1) * 24 * 60 * 60 * 1000);
    await prisma.emailLog.create({
      data: {
        subject: 'Quick question about your company',
        status: statuses[i % statuses.length],
        leadId: leads[i].id,
        campaignId: campaign.id,
        emailAccountId: account.id,
        userId: user.id,
        sentAt,
        openedAt: i % 3 === 0 ? new Date(sentAt.getTime() + 3600000) : null,
        repliedAt: i % 5 === 0 ? new Date(sentAt.getTime() + 7200000) : null,
        openCount: i % 3 === 0 ? Math.floor(Math.random() * 4) + 1 : 0,
      },
    });
  }

  console.log('Seed completed. Login: demo@crm.io / password123');
}

main().catch(console.error).finally(() => prisma.$disconnect());
