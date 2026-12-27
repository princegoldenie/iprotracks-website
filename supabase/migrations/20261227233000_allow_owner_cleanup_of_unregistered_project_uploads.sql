drop policy if exists project_submission_storage_owner_delete_unregistered on storage.objects;
create policy project_submission_storage_owner_delete_unregistered on storage.objects for delete to authenticated
using (
 bucket_id='iprotracks-project-submissions'
 and (storage.foldername(name))[1]=(select auth.uid())::text
 and not exists(select 1 from public.project_submissions ps where ps.storage_path=name and ps.user_id=(select auth.uid()))
);
