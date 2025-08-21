import { createLazyFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { PageLayout } from '../components/common';
import { TravelPageSEO } from '../components/seo/seo-wrapper';
import { Button, FormInput, TagsInput } from '../components/ui';
import { useAuth } from '../contexts/auth/auth-context';
import { TravelService } from '../services/travel/travel-service';
import type { TravelPlan } from '../types/travel';

const TravelPage: React.FC = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [plans, setPlans] = useState<TravelPlan[]>([]);
  const [shared, setShared] = useState<TravelPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [destinations, setDestinations] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        if (currentUser) {
          const mine = await TravelService.getMyPlans(currentUser);
          setPlans(mine);
          const sharedWithMe = await TravelService.getSharedWithMe(currentUser);
          setShared(sharedWithMe);
        } else {
          const pub = await TravelService.getPublicPlans();
          setPlans(pub);
          setShared([]);
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [currentUser]);

  return (
    <TravelPageSEO>
      <PageLayout description="Plan your backpacking adventures" title="Travel">
        <div className="mx-auto max-w-5xl py-8">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-bold text-2xl text-primary-800">
              Travel Planning
            </h2>
            {currentUser && (
              <div className="flex flex-wrap gap-2">
                <FormInput
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Trip title"
                  value={title}
                />
                <FormInput
                  onChange={(e) => setStartDate(e.target.value)}
                  type="date"
                  value={startDate}
                />
                <FormInput
                  onChange={(e) => setEndDate(e.target.value)}
                  type="date"
                  value={endDate}
                />
                <TagsInput
                  onChange={setDestinations}
                  placeholder="Add destination and press Enter"
                  value={destinations}
                />
                <FormInput
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notes"
                  value={notes}
                />
                <Button
                  onClick={async () => {
                    if (!title.trim()) {
                      return;
                    }
                    const created = await TravelService.createPlan(
                      {
                        title: title.trim(),
                        destinations,
                        startDate,
                        endDate,
                        notes,
                        visibility: 'PRIVATE',
                      },
                      currentUser
                    );
                    setPlans((p) => [created, ...p]);
                    setTitle('');
                    setDestinations([]);
                    setStartDate('');
                    setEndDate('');
                    setNotes('');
                    navigate({
                      to: '/travel/$planId',
                      params: { planId: created.id },
                    });
                  }}
                >
                  Create
                </Button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="text-primary-700">Loading…</div>
          ) : (
            <div>
              {plans.length === 0 ? (
                <div className="rounded-md border bg-white p-6 text-center text-primary-700">
                  No plans yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {plans.map((p) => (
                    <a
                      className="rounded-lg border bg-white p-4 shadow-sm hover:border-primary-200"
                      href={`/travel/${p.id}`}
                      key={p.id}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate({
                          to: '/travel/$planId',
                          params: { planId: p.id },
                        });
                      }}
                    >
                      <div className="mb-1 font-semibold text-primary-800">
                        {p.title}
                      </div>
                      <div className="text-primary-700 text-sm">
                        {(p.destinations || []).join(' · ') || '—'}
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {currentUser && (
            <div className="mt-8">
              <h3 className="mb-2 font-semibold text-primary-800">
                Shared with me
              </h3>
              {shared.length === 0 ? (
                <div className="rounded-md border bg-white p-4 text-primary-700">
                  —
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {shared.map((p) => (
                    <a
                      className="rounded-lg border bg-white p-4 shadow-sm hover:border-primary-200"
                      href={`/travel/${p.id}`}
                      key={p.id}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate({
                          to: '/travel/$planId',
                          params: { planId: p.id },
                        });
                      }}
                    >
                      <div className="mb-1 font-semibold text-primary-800">
                        {p.title}
                      </div>
                      <div className="text-primary-700 text-sm">
                        {(p.destinations || []).join(' · ') || '—'}
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </PageLayout>
    </TravelPageSEO>
  );
};

export const Route = createLazyFileRoute('/travel')({
  component: TravelPage,
});
