import { useState } from 'react';
import type { TravelPlan, CreateTravelPlanData, UpdateTravelPlanData, TravelItineraryItem } from '@/types/travel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Calendar,
  Eye,
  EyeOff,
  Globe,
  MapPin,
  Plus,
  Users,
  X,
  FileText,
  Route,
} from 'lucide-react';
import { useAppForm } from '@/components/forms/form-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from 'react-i18next';

type FormData = {
  title: string;
  destinations: string[];
  start_date: string;
  end_date: string;
  notes: string;
  visibility: 'PRIVATE' | 'PUBLIC';
  participant_ids: string[];
  itinerary: TravelItineraryItem[];
};

type TravelPlanFormProps = {
  initialValues?: Partial<FormData>;
  onSubmit: (data: Omit<CreateTravelPlanData, 'owner_id' | 'created_at' | 'updated_at' | 'id'> | UpdateTravelPlanData) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  error?: string | null;
};

// Helper function to convert TravelPlan to FormData
export function travelPlanToFormData(plan: TravelPlan): Partial<FormData> {
  return {
    title: plan.title ?? '',
    destinations: plan.destinations ?? [],
    start_date: plan.start_date ?? '',
    end_date: plan.end_date ?? '',
    notes: plan.notes ?? '',
    visibility: (plan.visibility as 'PRIVATE' | 'PUBLIC') || 'PRIVATE',
    participant_ids: plan.participant_ids ?? [],
    itinerary: (plan.itinerary as TravelItineraryItem[]) || [],
  };
}

export function TravelPlanForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel = 'Create Plan',
  cancelLabel = 'Cancel',
  loading = false,
  error,
}: TravelPlanFormProps) {
  const { t } = useTranslation();
  const [destinationInput, setDestinationInput] = useState('');
  const [participantEmail, setParticipantEmail] = useState('');
  const [itineraryItem, setItineraryItem] = useState({ date: '', title: '', note: '', location: '' });

  const defaultFormData: FormData = {
    title: '',
    destinations: [],
    start_date: '',
    end_date: '',
    notes: '',
    visibility: 'PRIVATE',
    participant_ids: [],
    itinerary: [],
  };

  const form = useAppForm({
    defaultValues: {
      ...defaultFormData,
      ...initialValues,
    } as FormData,
    onSubmit: async ({ value }) => {
      const data = {
        title: value.title,
        destinations: value.destinations.length > 0 ? value.destinations : undefined,
        start_date: value.start_date || undefined,
        end_date: value.end_date || undefined,
        notes: value.notes || undefined,
        visibility: value.visibility,
        participant_ids: value.participant_ids.length > 0 ? value.participant_ids : undefined,
        itinerary: value.itinerary.length > 0 ? value.itinerary as unknown as typeof value.itinerary : undefined,
      } as Omit<CreateTravelPlanData, 'owner_id' | 'created_at' | 'updated_at' | 'id'> | UpdateTravelPlanData;

      await onSubmit(data);
    },
  });

  const getDuration = () => {
    const startDate = form.state.values.start_date;
    const endDate = form.state.values.end_date;
    if (!startDate || !endDate) {
      return '';
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return `${diffDays} days`;
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      className="space-y-6"
    >
      {/* Error Display */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {/* Basic Information */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-primary" />
            <CardTitle>{t('travel.create.basicInfo', 'Basic Information')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form.AppField name="title">
            {(field) => (
              <field.TextField
                label={t('travel.create.tripTitle', 'Trip Title')}
                name="title"
                placeholder={t(
                  'travel.create.titlePlaceholder',
                  'e.g. Backpacking Europe 2024'
                )}
                required
              />
            )}
          </form.AppField>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <form.AppField name="start_date">
              {(field) => (
                <div className="space-y-2">
                  <Label>{t('travel.create.startDate', 'Start Date')}</Label>
                  <Input
                    type="date"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    required
                  />
                </div>
              )}
            </form.AppField>

            <form.AppField name="end_date">
              {(field) => (
                <div className="space-y-2">
                  <Label>{t('travel.create.endDate', 'End Date')}</Label>
                  <Input
                    type="date"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    required
                  />
                </div>
              )}
            </form.AppField>
          </div>

          {/* Duration Display */}
          {form.state.values.start_date && form.state.values.end_date && (
            <div className="flex items-center gap-2 text-primary text-sm">
              <Calendar className="h-4 w-4" />
              <span>
                {t('travel.create.duration', 'Duration')}: {getDuration()}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Destinations */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            <CardTitle>{t('travel.create.destinations', 'Destinations')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              value={destinationInput}
              onChange={(e) => setDestinationInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && destinationInput.trim()) {
                  e.preventDefault();
                  const current = form.state.values.destinations || [];
                  if (!current.includes(destinationInput.trim())) {
                    form.setFieldValue('destinations', [...current, destinationInput.trim()]);
                  }
                  setDestinationInput('');
                }
              }}
              placeholder={t(
                'travel.create.destinationPlaceholder',
                'Add destination...'
              )}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (destinationInput.trim()) {
                  const current = form.state.values.destinations || [];
                  if (!current.includes(destinationInput.trim())) {
                    form.setFieldValue('destinations', [...current, destinationInput.trim()]);
                  }
                  setDestinationInput('');
                }
              }}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              {t('travel.create.add', 'Add')}
            </Button>
          </div>

          {/* Destinations List */}
          {form.state.values.destinations && form.state.values.destinations.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {form.state.values.destinations.map((destination, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-primary text-sm"
                >
                  <MapPin className="h-3 w-3" />
                  <span>{destination}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const current = form.state.values.destinations || [];
                      form.setFieldValue('destinations', current.filter((_, i) => i !== index));
                    }}
                    className="text-primary hover:text-primary/80"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Itinerary */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Route className="h-5 w-5 text-primary" />
            <CardTitle>{t('travel.create.itinerary', 'Itinerary')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
              <Input
                type="date"
                value={itineraryItem.date}
                onChange={(e) => setItineraryItem({ ...itineraryItem, date: e.target.value })}
                placeholder={t('travel.itinerary.date', 'Date')}
              />
              <Input
                value={itineraryItem.title}
                onChange={(e) => setItineraryItem({ ...itineraryItem, title: e.target.value })}
                placeholder={t('travel.itinerary.titlePlaceholder', 'Activity title')}
                required
              />
              <Input
                value={itineraryItem.location}
                onChange={(e) => setItineraryItem({ ...itineraryItem, location: e.target.value })}
                placeholder={t('travel.itinerary.location', 'Location')}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (itineraryItem.title.trim()) {
                    const current = form.state.values.itinerary || [];
                    const newItem: TravelItineraryItem = {
                      id: Math.random().toString(36).slice(2),
                      date: itineraryItem.date || undefined,
                      title: itineraryItem.title,
                      note: itineraryItem.note || undefined,
                      location: itineraryItem.location || undefined,
                    };
                    form.setFieldValue('itinerary', [...current, newItem]);
                    setItineraryItem({ date: '', title: '', note: '', location: '' });
                  }
                }}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                {t('common.add', 'Add')}
              </Button>
            </div>
            {itineraryItem.title && (
              <Input
                value={itineraryItem.note}
                onChange={(e) => setItineraryItem({ ...itineraryItem, note: e.target.value })}
                placeholder={t('travel.itinerary.note', 'Note (optional)')}
              />
            )}
          </div>

          {/* Itinerary List */}
          {form.state.values.itinerary && form.state.values.itinerary.length > 0 && (
            <div className="space-y-2">
              {form.state.values.itinerary.map((item, index) => (
                <div
                  key={item.id || index}
                  className="flex items-center justify-between rounded-md border bg-muted/50 p-3"
                >
                  <div className="flex-1">
                    <div className="font-medium">{item.title}</div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      {item.date && (
                        <>
                          <Calendar className="h-3 w-3" />
                          <span>{item.date}</span>
                        </>
                      )}
                      {item.location && (
                        <>
                          <MapPin className="h-3 w-3" />
                          <span>{item.location}</span>
                        </>
                      )}
                    </div>
                    {item.note && (
                      <p className="mt-1 text-sm text-muted-foreground">{item.note}</p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const current = form.state.values.itinerary || [];
                      form.setFieldValue('itinerary', current.filter((_, i) => i !== index));
                    }}
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Participants */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <CardTitle>{t('travel.create.participants', 'Participants')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              type="email"
              value={participantEmail}
              onChange={(e) => setParticipantEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && participantEmail.trim()) {
                  e.preventDefault();
                  const current = form.state.values.participant_ids || [];
                  if (!current.includes(participantEmail.trim())) {
                    form.setFieldValue('participant_ids', [...current, participantEmail.trim()]);
                  }
                  setParticipantEmail('');
                }
              }}
              placeholder={t(
                'travel.create.participantPlaceholder',
                'Add participant email...'
              )}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (participantEmail.trim()) {
                  const current = form.state.values.participant_ids || [];
                  if (!current.includes(participantEmail.trim())) {
                    form.setFieldValue('participant_ids', [...current, participantEmail.trim()]);
                  }
                  setParticipantEmail('');
                }
              }}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              {t('travel.create.add', 'Add')}
            </Button>
          </div>

          {/* Participants List */}
          {form.state.values.participant_ids && form.state.values.participant_ids.length > 0 && (
            <div className="space-y-2">
              {form.state.values.participant_ids.map((participant, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{participant}</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const current = form.state.values.participant_ids || [];
                      form.setFieldValue('participant_ids', current.filter((_, i) => i !== index));
                    }}
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notes */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <CardTitle>{t('travel.create.notes', 'Notes & Details')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form.AppField name="notes">
            {(field) => (
              <field.Textarea
                label={t('travel.create.notesLabel', 'Additional Notes')}
                name="notes"
                placeholder={t(
                  'travel.create.notesPlaceholder',
                  'Describe your trip, special requirements, or any other details...'
                )}
                rows={4}
              />
            )}
          </form.AppField>
        </CardContent>
      </Card>

      {/* Visibility */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-primary" />
            <CardTitle>{t('travel.create.visibility', 'Visibility & Sharing')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form.AppField name="visibility">
            {(field) => (
              <div className="space-y-3">
                <label
                  className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-muted/50"
                  htmlFor="visibility-private"
                >
                  <input
                    type="radio"
                    id="visibility-private"
                    name="visibility"
                    value="PRIVATE"
                    checked={field.state.value === 'PRIVATE'}
                    onChange={(e) => field.handleChange(e.target.value as 'PRIVATE' | 'PUBLIC')}
                    className="h-4 w-4 text-primary focus:ring-primary"
                  />
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1">
                    <div className="font-medium">
                      {t('travel.visibility.private', 'Private')}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {t(
                        'travel.visibility.privateDesc',
                        'Only you and invited participants can see this plan'
                      )}
                    </div>
                  </div>
                </label>

                <label
                  className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-muted/50"
                  htmlFor="visibility-public"
                >
                  <input
                    type="radio"
                    id="visibility-public"
                    name="visibility"
                    value="PUBLIC"
                    checked={field.state.value === 'PUBLIC'}
                    onChange={(e) => field.handleChange(e.target.value as 'PRIVATE' | 'PUBLIC')}
                    className="h-4 w-4 text-primary focus:ring-primary"
                  />
                  <Eye className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1">
                    <div className="font-medium">
                      {t('travel.visibility.public', 'Public')}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {t(
                        'travel.visibility.publicDesc',
                        'Anyone can discover and view this plan'
                      )}
                    </div>
                  </div>
                </label>
              </div>
            )}
          </form.AppField>
        </CardContent>
      </Card>

      {/* Submit */}
      <form.Subscribe
        selector={(state) => [state.canSubmit, state.isSubmitting]}
      >
        {([canSubmit, isSubmitting]) => (
          <div className="flex gap-3">
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting || loading}
              >
                {cancelLabel}
              </Button>
            )}
            <form.SubmitButton
              disabled={!canSubmit || isSubmitting || loading}
              loading={isSubmitting || loading}
            >
              {submitLabel}
            </form.SubmitButton>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}

