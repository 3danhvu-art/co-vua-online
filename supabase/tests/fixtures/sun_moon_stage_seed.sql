-- TEST DATA ONLY. The release migration does not apply this file.
insert into sun_moon_private.login_calendar values
 ('sm-launch-v1',1,0,100,0,1),('sm-launch-v1',2,100,0,1,0),
 ('sm-launch-v1',3,150,150,0,0),('sm-launch-v1',4,50,50,2,2),
 ('sm-launch-v1',5,0,0,1,0),('sm-launch-v1',6,0,0,0,1),('sm-launch-v1',7,0,0,3,3);
insert into sun_moon_private.catalog (season,item,label,kind,target,amount,duplicate_marks) values
 ('sm-launch-v1','sun-skin','Nhật Điện · Bản Ngày','skin','sun-moon-day-prize',0,30),
 ('sm-launch-v1','moon-skin','Nguyệt Điện · Bản Đêm','skin','sun-moon-night-prize',0,30),
 ('sm-launch-v1','sun-frame','Khung Nhật Điện','frame','event-sun',0,30),
 ('sm-launch-v1','moon-frame','Khung Nguyệt Điện','frame','event-moon',0,30),
 ('sm-launch-v1','art','Ảnh kỷ niệm','keepsake',null,0,30),
 ('sm-launch-v1','marks','Ấn sự kiện','marks',null,25,0),
 ('sm-launch-v1','chest','Hòm Thần Điện','chest',null,0,0);
insert into sun_moon_private.draw_pool
select 'sm-launch-v1',b.banner,p.item,p.bp,p.jackpot,p.pity
from (values('sun'),('moon')) b(banner)
cross join lateral (values (b.banner||'-skin',100,true,false),(b.banner||'-frame',1500,false,false),
  ('art',900,false,false),('marks',4000,false,true),('chest',3500,false,false)) p(item,bp,jackpot,pity);
insert into sun_moon_private.shop values ('sm-launch-v1','sun','sun-frame',450),('sm-launch-v1','moon','moon-frame',450);
insert into sun_moon_private.chest_pool values ('sm-launch-v1','chest','marks',8000),('sm-launch-v1','chest','art',2000);
update public.skins set active=true where id in ('sun-moon-day-prize','sun-moon-night-prize');
update sun_moon_private.seasons set enabled=true,soft_start=8,hard_pull=12,pity_step_bp=500,
  starts_at=date_trunc('day',clock_timestamp())-interval '1 day',
  earn_ends_at=date_trunc('day',clock_timestamp())+interval '14 days',
  spend_ends_at=date_trunc('day',clock_timestamp())+interval '15 days'
where id='sm-launch-v1';
