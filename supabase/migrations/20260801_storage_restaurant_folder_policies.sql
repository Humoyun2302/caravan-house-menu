-- Restrict dish-images / restaurant-assets uploads to the staff member's restaurant folder.
-- Path shape: {restaurant_id}/...

drop policy if exists storage_auth_upload on storage.objects;
drop policy if exists storage_auth_update on storage.objects;
drop policy if exists storage_auth_delete on storage.objects;

create policy storage_auth_upload
on storage.objects
for insert
to authenticated
with check (
  bucket_id = any (array['dish-images'::text, 'restaurant-assets'::text])
  and auth.role() = 'authenticated'
  and public.has_min_role('editor'::public.app_role)
  and (storage.foldername(name))[1] = public.current_restaurant_id()::text
);

create policy storage_auth_update
on storage.objects
for update
to authenticated
using (
  bucket_id = any (array['dish-images'::text, 'restaurant-assets'::text])
  and auth.role() = 'authenticated'
  and public.has_min_role('editor'::public.app_role)
  and (storage.foldername(name))[1] = public.current_restaurant_id()::text
)
with check (
  bucket_id = any (array['dish-images'::text, 'restaurant-assets'::text])
  and auth.role() = 'authenticated'
  and public.has_min_role('editor'::public.app_role)
  and (storage.foldername(name))[1] = public.current_restaurant_id()::text
);

create policy storage_auth_delete
on storage.objects
for delete
to authenticated
using (
  bucket_id = any (array['dish-images'::text, 'restaurant-assets'::text])
  and auth.role() = 'authenticated'
  and public.has_min_role('editor'::public.app_role)
  and (storage.foldername(name))[1] = public.current_restaurant_id()::text
);
