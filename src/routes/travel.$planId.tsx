import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
import { PageLayout } from '../components/common/page-layout';
import { FormInput } from '../components/forms/form-input';
import { Button } from '../components/ui/button';
import { useAuth } from '../contexts/auth/auth-context';
import { useMessages } from '../contexts/messages/messages-context';
import { TravelService } from '../services/travel/travel-service';
import type { TravelItineraryItem, TravelPlan } from '../types/travel';

export const Route = createFileRoute('/travel/$planId')({
  component: TravelPlanDetail,
});

function TravelPlanDetail() {
  const { planId } = Route.useParams();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<TravelPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [itinerary, setItinerary] = useState<TravelItineraryItem[]>([]);
  const [visibility, setVisibility] = useState<'PRIVATE' | 'PUBLIC'>('PRIVATE');
  const [participantInput, setParticipantInput] = useState('');
  const { openOrStartConversation } = useMessages();

  const isOwner = useMemo(
    () => plan && currentUser && plan.ownerId === currentUser.uid,
    [plan, currentUser]
  );

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const p = await TravelService.getById(planId);
        setPlan(p);
        if (p) {
          setTitle(p.title);
          setNotes(p.notes || '');
          setItinerary(p.itinerary || []);
          setVisibility((p.visibility as 'PRIVATE' | 'PUBLIC') || 'PRIVATE');
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [planId]);

  if (loading) {
    return (
      <PageLayout title="Travel Plan">
        <div className="p-6 text-gray-600">Loading…</div>
      </PageLayout>
    );
  }
  if (!plan) {
    return (
      <PageLayout title="Travel Plan">
        <div className="p-6 text-gray-600">Plan not found.</div>
      </PageLayout>
    );
  }

  return (
    <PageLayout description="Trip details and itinerary" title={plan.title}>
      <div className="mx-auto max-w-3xl space-y-6 p-4">
        <div className="rounded-lg border bg-white p-4">
          <div className="mb-2 font-semibold text-gray-900">Basics</div>
          {isOwner ? (
            <div className="space-y-2">
              <FormInput
                onChange={(e) => setTitle(e.target.value)}
                value={title}
              />
              <FormInput
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes"
                value={notes}
              />
              <div className="flex items-center gap-2 text-sm">
                <label className="text-gray-700" htmlFor="visibility-select">
                  Visibility
                </label>
                <select
                  className="rounded border px-2 py-1"
                  id="visibility-select"
                  onChange={(e) =>
                    setVisibility(e.target.value as 'PRIVATE' | 'PUBLIC')
                  }
                  value={visibility}
                >
                  <option value="PRIVATE">Private</option>
                  <option value="PUBLIC">Public</option>
                </select>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={async () => {
                    const updated = await TravelService.updatePlan(
                      plan.id,
                      { title, notes, itinerary, visibility },
                      currentUser
                    );
                    setPlan(updated);
                  }}
                >
                  Save
                </Button>
                <Button
                  onClick={() => navigate({ to: '/travel' })}
                  variant="outline"
                >
                  Back
                </Button>
                <Button
                  onClick={async () => {
                    await TravelService.deletePlan(plan.id, currentUser);
                    navigate({ to: '/travel' });
                  }}
                  variant="secondary"
                >
                  Delete
                </Button>
              </div>
            </div>
          ) : (
            <div className="whitespace-pre-wrap text-gray-700">
              {plan.notes || '—'}
            </div>
          )}
        </div>

        <div className="rounded-lg border bg-white p-4">
          <div className="mb-2 font-semibold text-gray-900">Itinerary</div>
          {isOwner && (
            <div className="mb-3 flex gap-2">
              <FormInput id="it-date" type="date" />
              <FormInput id="it-title" placeholder="Activity title" />
              <Button
                onClick={() => {
                  const dateInput = document.getElementById(
                    'it-date'
                  ) as HTMLInputElement | null;
                  const titleInput = document.getElementById(
                    'it-title'
                  ) as HTMLInputElement | null;
                  const item: TravelItineraryItem = {
                    id: Math.random().toString(36).slice(2),
                    date: dateInput?.value || undefined,
                    title: titleInput?.value || '',
                  };
                  if (!item.title.trim()) {
                    return;
                  }
                  setItinerary((prev) => [...prev, item]);
                  if (titleInput) {
                    titleInput.value = '';
                  }
                  if (dateInput) {
                    dateInput.value = '';
                  }
                }}
              >
                Add
              </Button>
              <Button
                onClick={async () => {
                  const updated = await TravelService.updatePlan(
                    plan.id,
                    { itinerary },
                    currentUser
                  );
                  setPlan(updated);
                }}
                variant="outline"
              >
                Save itinerary
              </Button>
            </div>
          )}
          {itinerary.length === 0 ? (
            <div className="text-gray-600">No items.</div>
          ) : (
            <div className="space-y-2">
              {itinerary.map((it) => (
                <div
                  className="flex items-center justify-between rounded border p-2"
                  key={it.id}
                >
                  <div className="text-gray-800">
                    <div className="font-medium">{it.title}</div>
                    <div className="text-gray-500 text-sm">{it.date || ''}</div>
                  </div>
                  {isOwner && (
                    <Button
                      onClick={() =>
                        setItinerary((prev) =>
                          prev.filter((x) => x.id !== it.id)
                        )
                      }
                      variant="secondary"
                    >
                      Remove
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border bg-white p-4">
          <div className="mb-2 font-semibold text-gray-900">Participants</div>
          {isOwner ? (
            <div className="mb-3 flex gap-2">
              <FormInput
                onChange={(e) => setParticipantInput(e.target.value)}
                placeholder="Enter user UID to invite"
                value={participantInput}
              />
              <Button
                onClick={async () => {
                  const uid = participantInput.trim();
                  if (!uid) {
                    return;
                  }
                  const list = Array.from(
                    new Set([...(plan.participantIds || []), uid])
                  );
                  const updated = await TravelService.updatePlan(
                    plan.id,
                    { participantIds: list },
                    currentUser
                  );
                  setPlan(updated);
                  setParticipantInput('');
                }}
              >
                Add
              </Button>
            </div>
          ) : null}
          <div className="space-y-2">
            {(plan.participantIds || []).length === 0 ? (
              <div className="text-gray-600">No participants.</div>
            ) : (
              (plan.participantIds || []).map((uid) => (
                <div
                  className="flex items-center justify-between rounded border p-2 text-sm"
                  key={uid}
                >
                  <span className="text-gray-800">{uid}</span>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => {
                        void openOrStartConversation({
                          type: 'USER',
                          participantIds: [uid],
                        });
                      }}
                      variant="outline"
                    >
                      Message
                    </Button>
                    {isOwner && (
                      <Button
                        onClick={async () => {
                          const list = (plan.participantIds || []).filter(
                            (x) => x !== uid
                          );
                          const updated = await TravelService.updatePlan(
                            plan.id,
                            { participantIds: list },
                            currentUser
                          );
                          setPlan(updated);
                        }}
                        variant="secondary"
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </PageLayout>
  );
}

export default TravelPlanDetail;
