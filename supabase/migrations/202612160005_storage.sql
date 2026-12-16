-- Existing buckets are brought to the declared configuration. Public downloads
-- bypass SELECT policies, so only non-personal, reviewed media belongs there.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('exercises', 'exercises', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif','video/mp4']),
  ('equipment', 'equipment', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('announcements', 'announcements', false, 5242880, array['image/jpeg','image/png','image/webp']),
  ('avatars', 'avatars', false, 2097152, array['image/jpeg','image/png','image/webp']),
  ('chat-attachments', 'chat-attachments', false, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy catalog_media_list on storage.objects for select to authenticated
  using (bucket_id in ('exercises', 'equipment') and internal.active_account());

create policy avatar_owner_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and internal.active_account()
    and split_part(name, '/', 1) = (select auth.uid())::text);

create policy chat_attachment_participant_read on storage.objects for select to authenticated
  using (bucket_id = 'chat-attachments' and internal.active_account() and exists (
    select 1 from public.messages m where m.attachment_path = name
      and internal.conversation_access(m.conversation_id)
  ));

create policy announcement_media_audience_read on storage.objects for select to authenticated
  using (bucket_id = 'announcements' and internal.active_account() and exists (
    select 1 from public.announcements a where a.image_path = name
  ));

-- No client INSERT/UPDATE/DELETE policies. Uploads require a trusted server-side
-- operation that checks signature bytes, file size, path and the actor's scope.
