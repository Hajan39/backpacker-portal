import { createFileRoute } from '@tanstack/react-router'
import ProfileForm from '../../components/forms/user/profile-form'

export const ProfilePage: React.FC = () => {
  return <ProfileForm />
}

export const Route = createFileRoute('/me/profile')({
  component: ProfilePage,
})
