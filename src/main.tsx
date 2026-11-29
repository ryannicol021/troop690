import React,{
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import {createRoot} from 'react-dom/client';
import {
  BrowserRouter,
  useNavigate,
  useLocation,
  Link
} from 'react-router-dom';
import './styles.css';
import {api,post,put} from './lib/api';
import {
  AlignmentType,
  Document as WordDocument,
  PageBreak,
  Paragraph,
  Packer,
  ShadingType,
  TextRun
} from 'docx';

import {htmlToContent} from 'docx/html';

const nav=[['/','Home','public'],['/eagles','Eagle Scouts','public'],['/calendar','Calendar','CAL'],['/photos','Photos','PHV'],['/leadership','Leadership','public'],['/advancement','Advancement','public'],['/uniform','Scout Uniform','public']];
const adminNav=[['/email','Email','EML'],['/member-info','Member Info','MIV'],['/administration','Administration','__ADMIN_ROLE__']];

function App(){
  const [actualMe,setActualMe]=useState<any>(null);
  const [footerLinks,setFooterLinks]=useState({
    charteredOrganization:'',
    charteredOrganizationUrl:'',
    localCouncil:'',
    localCouncilUrl:''
  });
  const [viewAs,setViewAs]=useState('Administrator');
  const [viewAsPermissions,setViewAsPermissions]=
    useState<Record<string,string[]>>({});
  const [authReady,setAuthReady]=useState(false);
  const [open,setOpen]=useState<'account'|'nav'|null>(null);
  const [viewAsOpen,setViewAsOpen]=useState(false);
  const [viewAsChoice,setViewAsChoice]=useState('Administrator');
  const [editMode,setEditMode]=useState(false);
  const [currentModeChoice,setCurrentModeChoice]=
    useState<'view'|'edit'>('view');
  const navg=useNavigate();
  const loc=useLocation();
  const currentPath=
    loc.pathname.replace(/\/+$/,'')||'/';
  const isNavActive=(p:string)=>{
    if(p==='/')
      return currentPath==='/';
  
    return currentPath===p||
      currentPath.startsWith(p+'/');
  };
  const editModePermissions=[
    'CONT',
    'HOME',
    'EAGLE',
    'LEAD',
    'HIST',
    'ADV',
    'UNIF'
  ];

  const canUseCurrentView=
    !!actualMe&&
    (
      !!actualMe.isAdministrator||
      editModePermissions.some(
        code=>actualMe.permissions?.includes(code)
      )
    );
  
  const currentRole=!actualMe?
    'Guest':
    actualMe.isAdministrator?
      viewAs:
      actualMe.person?.adult_leader?
        'Adult Leader':
      actualMe.person?.adult?
        'Adult':
      'Youth';

useEffect(()=>{
  api('/me')
    .then(async x=>{
      setActualMe(x.user);

      if(x.user?.isAdministrator){
        try{
          const options=
            await api('/admin/view-as-options');

          setViewAsPermissions(
            options.roles||{}
          );
        }catch{}
      }
    })
    .catch(()=>{})
    .finally(()=>setAuthReady(true));
},[]);

useEffect(()=>{
  api('/footer-links')
    .then(setFooterLinks)
    .catch(()=>{});
},[]);

const me=
  actualMe?.isAdministrator&&
  viewAs!=='Administrator'?
    viewAs==='Guest'?
      null:
      {
        ...actualMe,
        isAdministrator:false,
        permissions:[
          ...new Set([
            ...(viewAsPermissions[
              viewAs==='Adult Leader'?
                'ADULTL':
              viewAs.toUpperCase()
            ]||[]),

            ...(
              viewAs==='Youth'?
                ['CAL','PHV']:
              viewAs==='Adult'||
              viewAs==='Adult Leader'?
                ['CAL','PHV','SET']:
              []
            )
          ])
        ],
        person:actualMe.person
      }:
    actualMe;

    const can=(p:string)=>
    !!me &&
    (
      p==='__ADMIN_ROLE__'?
        !!me.isAdministrator:
        !!me.permissions?.includes(p)
    );
  
  const visible=[
    ...nav.filter(x=>x[2]==='public'||can(x[2])),
    ...adminNav.filter(x=>can(x[2]))
  ];

  return <div className="app">
    <header>
      <button className="brand" onClick={()=>navg('/')}>Troop 690</button>
      <div className="header-actions">
        <div className="drop">
          <button
            aria-label="Account"
            onClick={()=>setOpen(v=>v==='account'?null:'account')}
          >
            <span className="person-icon" aria-hidden="true"></span>
          </button>
{open==='account'&&
  <div className="menu account-menu">
    {!actualMe?
      <button
        className={
          currentPath==='/login'?
            'active':
            ''
        }
        onClick={()=>{
          setOpen(null);
          navg('/login');
        }}
      >
        Log In
      </button>:
      can('SET')&&
        <button
          className={
            currentPath==='/update-info'?
              'active':
              ''
          }
          onClick={()=>{
            setOpen(null);
            navg('/update-info');
          }}
        >
          Update Info
        </button>
    }

{canUseCurrentView&&
  <button
    onClick={()=>{
      setOpen(null);
      setViewAsChoice(viewAs);
      setCurrentModeChoice(
        editMode?
          'edit':
          'view'
      );
      setViewAsOpen(true);
    }}
  >
    Current View
  </button>
}

    {actualMe&&
      <button onClick={async()=>{
        await post('/logout',{});
        setActualMe(null);
        setViewAs('Administrator');
        setOpen(null);
        navg('/');
      }}>
        Log Out
      </button>
    }
  </div>
}
        </div>

        <div className="drop">
          <button
            aria-label="Navigation"
            onClick={()=>setOpen(v=>v==='nav'?null:'nav')}
          >
            <span className="hamburger-icon" aria-hidden="true">
              <i></i><i></i><i></i>
            </span>
          </button>
          {open==='nav'&&
            <div className="menu nav-menu">
              {visible.map(([p,n])=>
                <button
                  key={p}
                  onClick={()=>{
                    setOpen(null);
                    navg(p)
                  }}
                  className={isNavActive(p)?'active':''}
                >
                  {n}
                </button>
              )}
            </div>
          }
        </div>
      </div>
    </header>

{viewAsOpen&&
  <div
    className="modal-backdrop"
    onMouseDown={e=>{
      if(e.target===e.currentTarget)
        setViewAsOpen(false);
    }}
  >
    <div className="modal-card current-view-modal">
      <div className="modal-header">
        <h2>Current View</h2>

        <button
          type="button"
          className="modal-close"
          aria-label="Close"
          onClick={()=>{
            setViewAsChoice(viewAs);
            setCurrentModeChoice(
              editMode?
                'edit':
                'view'
            );
            setViewAsOpen(false);
          }}
        >
          ×
        </button>
      </div>

      <form
        className="form"
        onSubmit={e=>{
          e.preventDefault();

          setEditMode(
            currentModeChoice==='edit'
          );

          if(actualMe?.isAdministrator)
            setViewAs(viewAsChoice);

          setViewAsOpen(false);
        }}
      >
        {(actualMe?.isAdministrator||canUseCurrentView)&&
          <section className="current-view-section">
            <h3>Current Mode</h3>

            <div className="current-view-choice-list">
              <label className="current-view-choice">
                <input
                  type="radio"
                  name="current-mode"
                  value="view"
                  checked={
                    currentModeChoice==='view'
                  }
                  onChange={()=>
                    setCurrentModeChoice('view')
                  }
                />
                <span>View Mode</span>
              </label>

              <label className="current-view-choice">
                <input
                  type="radio"
                  name="current-mode"
                  value="edit"
                  checked={
                    currentModeChoice==='edit'
                  }
                  onChange={()=>
                    setCurrentModeChoice('edit')
                  }
                />
                <span>Edit Mode</span>
              </label>
            </div>
          </section>
        }

        {actualMe?.isAdministrator&&
          <section className="current-view-section">
            <h3>Current Role</h3>

            <div className="current-view-choice-list">
              {[
                'Guest',
                'Youth',
                'Adult',
                'Adult Leader',
                'Administrator'
              ].map(role=>
                <label
                  className="current-view-choice"
                  key={role}
                >
                  <input
                    type="radio"
                    name="current-role"
                    value={role}
                    checked={
                      viewAsChoice===role
                    }
                    onChange={()=>
                      setViewAsChoice(role)
                    }
                  />
                  <span>{role}</span>
                </label>
              )}
            </div>
          </section>
        }

        <div className="button-row">
          <button className="primary">
            Apply
          </button>

          <button
            type="button"
            onClick={()=>{
              setViewAsChoice(viewAs);
              setCurrentModeChoice(
                editMode?
                  'edit':
                  'view'
              );
              setViewAsOpen(false);
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
}
    
    <main>
      <RouterPage
        me={me}
        setMe={setActualMe}
        authReady={authReady}
        editMode={editMode}
        currentRole={currentRole}
        viewAsActive={
          !!actualMe?.isAdministrator&&
          viewAs!=='Administrator'
        }
        viewAsRole={viewAs}
      />
    </main>

<footer>
  <div>
    © {new Date().getFullYear()} Troop 690. All rights reserved.
  </div>

  <div>
    {footerLinks.charteredOrganizationUrl?
      <a
        href={footerLinks.charteredOrganizationUrl}
        target="_blank"
        rel="noreferrer"
      >
        {footerLinks.charteredOrganization}
      </a>
      :
      <span>
        {footerLinks.charteredOrganization}
      </span>
    }
  </div>

  <div>
    {footerLinks.localCouncilUrl?
      <a
        href={footerLinks.localCouncilUrl}
        target="_blank"
        rel="noreferrer"
      >
        {footerLinks.localCouncil}
      </a>
      :
      <span>
        {footerLinks.localCouncil}
      </span>
    }
  </div>
</footer>
  </div>
}

function RouterPage({
  me,
  setMe,
  authReady,
  editMode,
  currentRole,
  viewAsActive,
  viewAsRole
}:{
  me:any,
  setMe:(x:any)=>void,
  authReady:boolean,
  editMode:boolean,
  currentRole:string,
  viewAsActive:boolean,
  viewAsRole:string
}){
  const rawPath=useLocation().pathname;
  const p=rawPath.replace(/\/+$/,'')||'/';

  const required:Record<string,string>={
    '/update-info':'SET',
    '/calendar':'CAL',
    '/photos':'PHV',
    '/member-info':'MIV',
    '/email':'EML',
    '/administration':'__ADMIN_ROLE__',
    '/eagles/resources':'EGRV'
  };

const requiredPermission=
  required[p]??
  (
    p.startsWith('/calendar/')?
      'CAL':
      p.startsWith('/photos/')?
        'PHV':
        undefined
  );

  if(!authReady&&requiredPermission)
    return <Page title=""><Loading/></Page>;

  if(
    requiredPermission&&
    (
      !me||
      (
        requiredPermission==='__ADMIN_ROLE__'?
          !me.isAdministrator:
          !me.permissions?.includes(requiredPermission)
      )
    )
  )
    return <NotFound/>;

  if(p==='/')
    return <Home
      me={me}
      editMode={editMode}
      currentRole={currentRole}
    />;
  if(p==='/login')return <Login setMe={setMe}/>;
  if(p.startsWith('/claim/'))return <Claim/>;
  if(p==='/update-info')return <UpdateInfo me={me}/>;
  if(p==='/eagles/resources')
    return <EagleResources me={me}/>;
  if(p==='/eagles')
    return <Eagles
      me={me}
      editMode={editMode}
    />;
  if(p==='/calendar')return <Calendar me={me}/>;
  if(p.startsWith('/calendar/'))
    return <CalendarEvent
      id={p.split('/')[2]}
      me={me}
      viewAsActive={viewAsActive}
      viewAsRole={viewAsRole}
      edit={p.split('/')[3]==='edit'}
    />;
  if(p==='/photos')return <Photos me={me}/>;
  if(p.startsWith('/photos/'))
    return <PhotoAlbum
      id={p.split('/')[2]}
      me={me}
    />;
  if(p==='/leadership')
    return <Leadership
      me={me}
      editMode={editMode}
    />;
  if(p==='/advancement')
    return <Advancement
      me={me}
      editMode={editMode}
    />;
  if(p==='/uniform')
    return <Uniform
      me={me}
      editMode={editMode}
    />;
  if(p==='/member-info')
  return <MemberInfo me={me}/>;
  if(p==='/email')return <Email/>;
  if(p==='/administration')return <Administration me={me}/>;

  return <NotFound/>
}

function Page({
  title,
  children,
  actions
}:{
  title?:string,
  children:React.ReactNode,
  actions?:React.ReactNode
}){
  return <section className="page">
    {(title||actions)&&
      <div className="page-head">
        {title&&<h1>{title}</h1>}
        {actions}
      </div>
    }
    {children}
  </section>
}

function Loading(){
  return <div className="muted"></div>
}

function Home({
  me,
  editMode,
  currentRole
}:{
  me:any,
  editMode:boolean,
  currentRole:string
}){
  const eventTypeClass=(type:string)=>{
    return (
      'calendar-event calendar-event-' +
      String(type||'Other')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g,'-')
    );
  };

  const [d,setD]=useState<any>();
  const [error,setError]=useState('');
  const [showAnnouncementModal,setShowAnnouncementModal]=useState(false);
  const [announcementTitle,setAnnouncementTitle]=useState('');
  const [announcementBody,setAnnouncementBody]=useState('');
  const [announcementError,setAnnouncementError]=useState('');
  const [editingAnnouncement,setEditingAnnouncement]=useState<any>(null);
  const [editingAnnouncements,setEditingAnnouncements]=useState(false);
  const [editingHistory,setEditingHistory]=useState(false);
  const [showHistoryModal,setShowHistoryModal]=useState(false);
  const [historyYear,setHistoryYear]=useState('');
  const [historyStatement,setHistoryStatement]=useState('');
  const [historyPriority,setHistoryPriority]=useState('');
  const [historyError,setHistoryError]=useState('');
  const [editingContact,setEditingContact]=useState(false);
const [editingContactItem,setEditingContactItem]=
  useState<any>(null);
const [showContactModal,setShowContactModal]=
  useState(false);
const [contactTitle,setContactTitle]=useState('');
const [contactType,setContactType]=
  useState<'Email'|'Phone'|'Link'>('Email');
const [contactValue,setContactValue]=useState('');
const [contactLinkText,setContactLinkText]=
  useState('');
const [contactRoles,setContactRoles]=
  useState<Record<string,boolean>>({
    Guest:false,
    Youth:false,
    Adult:false,
    'Adult Leader':false,
    Administrator:false
  });
const [contactError,setContactError]=useState('');

const canEditContact=
  !!me?.isAdministrator||
  !!me?.permissions?.includes('CONT');

const contactRoleColumn:Record<string,string>={
  Guest:'show_guest',
  Youth:'show_youth',
  Adult:'show_adult',
  'Adult Leader':'show_adult_leader',
  Administrator:'show_administrator'
};

const formatPhone=(value:string)=>{
  const digits=
    value
      .replace(/\D/g,'')
      .slice(0,10);

  if(!digits)
    return '';

  if(digits.length<=3)
    return `(${digits}`;

  if(digits.length<=6)
    return `(${digits.slice(0,3)}) ${digits.slice(3)}`;

  return `(${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6)}`;
};

const contactButtonText=(x:any)=>
  String(
    x.contact_type==='Link'?
      x.link_text||'Link':
    x.contact_value||''
  );

const contactHref=(x:any)=>{
  if(x.contact_type==='Email')
    return `mailto:${x.contact_value}`;

  if(x.contact_type==='Phone')
    return `sms:${String(x.contact_value||'').replace(/\D/g,'')}`;

  return x.contact_value||'#';
};

const openAddContact=()=>{
  setEditingContactItem(null);
  setContactTitle('');
  setContactType('Email');
  setContactValue('');
  setContactLinkText('');
  setContactRoles({
    Guest:false,
    Youth:false,
    Adult:false,
    'Adult Leader':false,
    Administrator:false
  });
  setContactError('');
  setShowContactModal(true);
};

const openEditContact=(x:any)=>{
  setEditingContactItem(x);
  setContactTitle(String(x.title||''));
  setContactType(
    String(x.contact_type||'Email') as
      'Email'|'Phone'|'Link'
  );
  setContactValue(String(x.contact_value||''));
  setContactLinkText(String(x.link_text||''));
  setContactRoles({
    Guest:Number(x.show_guest)===1,
    Youth:Number(x.show_youth)===1,
    Adult:Number(x.show_adult)===1,
    'Adult Leader':
      Number(x.show_adult_leader)===1,
    Administrator:
      Number(x.show_administrator)===1
  });
  setContactError('');
  setShowContactModal(true);
};

const closeContactModal=()=>{
  setShowContactModal(false);
  setEditingContactItem(null);
  setContactTitle('');
  setContactType('Email');
  setContactValue('');
  setContactLinkText('');
  setContactError('');
};

const saveContact=async(
  e:React.FormEvent
)=>{
  e.preventDefault();

  const selectedRoles=
    Object.entries(contactRoles)
      .filter(([,selected])=>selected)
      .map(([role])=>role);

  if(!contactTitle.trim()){
    setContactError('Title is required.');
    return;
  }

  if(!contactValue.trim()){
    setContactError('Contact is required.');
    return;
  }

  if(
    contactType==='Link'&&
    !contactLinkText.trim()
  ){
    setContactError('Link Text is required.');
    return;
  }

  if(!selectedRoles.length){
    setContactError(
      'Select at least one role.'
    );
    return;
  }

  try{
    setContactError('');

    const payload={
      title:contactTitle.trim(),
      contact_type:contactType,
      contact_value:
        contactType==='Phone'?
          formatPhone(contactValue):
          contactValue.trim(),
      link_text:
        contactType==='Link'?
          contactLinkText.trim():
          '',
      roles:selectedRoles
    };

    if(editingContactItem){
      await put(
        `/admin/home-contacts/${editingContactItem.id}`,
        payload
      );
    }else{
      await post(
        '/admin/home-contacts',
        payload
      );
    }

    setD(await api('/home'));
    closeContactModal();
  }catch(e:any){
    setContactError(
      e?.message||
      'Unable to save the contact.'
    );
  }
};

useEffect(()=>{
  api('/home')
    .then(setD)
    .catch((e:any)=>
      setError(
        e?.message||
        'Unable to load the homepage.'
      )
    );
},[]);

useEffect(()=>{
  if(!editMode){
    setEditingContact(false);
    setEditingHistory(false);
    setShowHistoryModal(false);
    setShowContactModal(false);
    setEditingContactItem(null);
  }
},[editMode]);

  if(error)
    return <Page><p className="error">{error}</p></Page>;

  if(!d)
    return <Page><Loading/></Page>;

  return <Page>
    <div className="hero-image">
      <img
        src="/images/home/troop-690.png"
        alt="Troop 690"
      />
    </div>

<section className="card home-contact-card">
  <div className="home-section-head">
    <h2>Contact</h2>

    {editMode&&canEditContact&&
      <div className="home-section-controls">
        {editingContact&&
          <button
            type="button"
            className="home-add-button"
            aria-label="Add contact"
            onClick={openAddContact}
          >
            +
          </button>
        }

        <button
          type="button"
          className="button home-section-edit-button"
          aria-label={
            editingContact?
              'Done editing contact':
              'Edit contact'
          }
          onClick={()=>{
            setEditingContact(
              value=>!value
            );

            if(editingContact)
              closeContactModal();
          }}
        >
          {editingContact?'Done':'Edit'}
        </button>
      </div>
    }
  </div>

  {(()=>{
    const roleColumn=
      contactRoleColumn[currentRole]||
      'show_guest';

    const contacts=(d.contacts||[])
      .filter((x:any)=>
        editingContact&&canEditContact?
          true:
          Number(x[roleColumn])===1
      );

    return contacts.map(
      (x:any,index:number)=>
        <div
          className={
            editingContact?
              'home-contact-option is-editing':
              'home-contact-option'
          }
          key={x.id}
        >
          <div className="home-contact-head">
            {editingContact&&
              <div className="home-contact-actions">
                <button
                  type="button"
                  className={
                    'leadership-change-button '+
                    'home-announcement-change-button'
                  }
                  onClick={()=>
                    openEditContact(x)
                  }
                >
                  Change
                </button>

                <button
                  type="button"
                  className="home-history-delete-button"
                  aria-label={
                    `Delete contact: ${x.title}`
                  }
                  onClick={async()=>{
                    if(!window.confirm(
                      `Delete the contact "${x.title}"?`
                    ))
                      return;

                    try{
                      await api(
                        `/admin/home-contacts/${x.id}`,
                        {method:'DELETE'}
                      );

                      setD(await api('/home'));
                    }catch(e:any){
                      setContactError(
                        e?.message||
                        'Unable to delete the contact.'
                      );
                    }
                  }}
                >
                  −
                </button>

                {contacts.length>1&&
                  index>0&&
                  <button
                    type="button"
                    className={
                      'home-announcement-move-button '+
                      'home-contact-move-up'
                    }
                    aria-label={
                      `Move "${x.title}" up`
                    }
                    onClick={async()=>{
                      try{
                        await api(
                          `/admin/home-contacts/${x.id}/move`,
                          {
                            method:'POST',
                            body:JSON.stringify({
                              direction:'up'
                            })
                          }
                        );

                        setD(await api('/home'));
                      }catch(e:any){
                        setContactError(
                          e?.message||
                          'Unable to move the contact.'
                        );
                      }
                    }}
                  >
                    ∧
                  </button>
                }

                {contacts.length>1&&
                  index<contacts.length-1&&
                  <button
                    type="button"
                    className={
                      'home-announcement-move-button '+
                      'home-contact-move-down'
                    }
                    aria-label={
                      `Move "${x.title}" down`
                    }
                    onClick={async()=>{
                      try{
                        await api(
                          `/admin/home-contacts/${x.id}/move`,
                          {
                            method:'POST',
                            body:JSON.stringify({
                              direction:'down'
                            })
                          }
                        );

                        setD(await api('/home'));
                      }catch(e:any){
                        setContactError(
                          e?.message||
                          'Unable to move the contact.'
                        );
                      }
                    }}
                  >
                    ∨
                  </button>
                }
              </div>
            }

            <h3>{x.title}</h3>
          </div>

          <a
            className="button"
            href={contactHref(x)}
            {...(
              x.contact_type==='Link'?
                {
                  target:'_blank',
                  rel:'noreferrer'
                }:
                {}
            )}
          >
            {contactButtonText(x)}
          </a>
        </div>
    );
  })()}

  {contactError&&
    <p className="error">
      {contactError}
    </p>
  }
</section>
    
{me&&
  <section className="card home-announcements-card">
    <div className="home-section-head">
      <h2>Announcements</h2>

      {me?.permissions?.includes('HOME')&&
        <div className="home-section-controls">
          {editingAnnouncements&&
            <button
              type="button"
              className="home-add-button"
              aria-label="Add announcement"
              onClick={()=>{
                setEditingAnnouncement(null);
                setAnnouncementTitle('');
                setAnnouncementBody('');
                setAnnouncementError('');
                setShowAnnouncementModal(true);
              }}
            >
              +
            </button>
          }

          <button
            type="button"
            className="button home-section-edit-button"
            aria-label={
              editingAnnouncements?
                'Done editing announcements':
                'Edit announcements'
            }
            onClick={()=>{
              setEditingAnnouncements(
                value=>!value
              );

              if(editingAnnouncements)
                setEditingAnnouncement(null);
            }}
          >
            {editingAnnouncements?'Done':'Edit'}
          </button>
        </div>
      }
    </div>

    {d.announcements?.length?
      d.announcements.map((a:any,index:number)=>
        <div
          className={
            editingAnnouncements?
              'home-announcement is-editing':
              'home-announcement'
          }
          key={a.id}
        >
<div className="home-announcement-head">
  {editingAnnouncements&&
    <div className="home-announcement-actions">
      <button
        type="button"
        className="leadership-change-button home-announcement-change-button"
        onClick={()=>{
          setEditingAnnouncement(a);
          setAnnouncementTitle(a.title);
          setAnnouncementBody(a.body);
          setAnnouncementError('');
          setShowAnnouncementModal(true);
        }}
      >
        Change
      </button>

      <button
        type="button"
        className="home-history-delete-button"
        aria-label={
          `Delete announcement: ${a.title}`
        }
        onClick={async()=>{
          if(!window.confirm(
            `Delete the announcement "${a.title}"?`
          ))
            return;

          try{
            await api(
              `/admin/announcements/${a.id}`,
              {method:'DELETE'}
            );

            const fresh=
              await api('/home');

            setD(fresh);
          }catch(e:any){
            setAnnouncementError(
              e?.message||
              'Unable to delete the announcement.'
            );
          }
        }}
      >
        −
      </button>

      {d.announcements.length>1&&
        index>0&&
        <button
          type="button"
          className="home-announcement-move-button home-announcement-move-up"
          aria-label={`Move "${a.title}" up`}
          onClick={async()=>{
            try{
              await api(
                `/admin/announcements/${a.id}/move`,
                {
                  method:'POST',
                  body:JSON.stringify({
                    direction:'up'
                  })
                }
              );

              const fresh=
                await api('/home');

              setD(fresh);
            }catch(e:any){
              setAnnouncementError(
                e?.message||
                'Unable to move the announcement.'
              );
            }
          }}
        >
          ∧
        </button>
      }

      {d.announcements.length>1&&
        index<d.announcements.length-1&&
        <button
          type="button"
          className="home-announcement-move-button home-announcement-move-down"
          aria-label={`Move "${a.title}" down`}
          onClick={async()=>{
            try{
              await api(
                `/admin/announcements/${a.id}/move`,
                {
                  method:'POST',
                  body:JSON.stringify({
                    direction:'down'
                  })
                }
              );

              const fresh=
                await api('/home');

              setD(fresh);
            }catch(e:any){
              setAnnouncementError(
                e?.message||
                'Unable to move the announcement.'
              );
            }
          }}
        >
          ∨
        </button>
      }
    </div>
  }

  <h3>{a.title}</h3>
</div>

<p>{a.body}</p>
        </div>
      ):
      <p className="muted">
        There are no current announcements.
      </p>
    }

    {announcementError&&
      <p className="error">
        {announcementError}
      </p>
    }
  </section>
}
        
    {me&&
      <>
        <section className="card">
          <h2>Upcoming Events</h2>

          {(()=>{
            const pad=(n:number)=>
              String(n).padStart(2,'0');

            const dateOnly=(value:string|Date)=>{
              const date=
                value instanceof Date?
                  value:
                  new Date(value);

              return new Date(
                date.getFullYear(),
                date.getMonth(),
                date.getDate()
              );
            };

            const dateKey=(value:Date)=>{
              return `${value.getFullYear()}-${
                pad(value.getMonth()+1)
              }-${pad(value.getDate())}`;
            };

            const formatTime=(value:string)=>{
              const date=new Date(value);

              return date.toLocaleTimeString(
                'en-US',
                {
                  hour:'numeric',
                  minute:'2-digit'
                }
              );
            };

            const eventTypeClass=(type:string)=>{
              return (
                'calendar-event calendar-event-' +
                String(type||'Other')
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g,'-')
              );
            };

            const eventInfo=(e:any,date:Date)=>{
              const start=dateOnly(e.start_at);

              const end=
                e.end_at?
                  dateOnly(e.end_at):
                  start;

              const current=dateOnly(date);

              const startsToday=
                current.getTime()===start.getTime();

              const endsToday=
                current.getTime()===end.getTime();

              const multiDay=
                start.getTime()!==end.getTime();

              if(Number(e.all_day)){
                return {
                  bar:true,
                  text:'All Day'
                };
              }

              if(!multiDay){
                return {
                  bar:false,
                  text:
                    `${formatTime(e.start_at)} – `+
                    `${formatTime(e.end_at)}`
                };
              }

              if(startsToday){
                return {
                  bar:true,
                  text:formatTime(e.start_at)
                };
              }

              if(endsToday){
                return {
                  bar:true,
                  text:formatTime(e.end_at)
                };
              }

              return {
                bar:true,
                text:'All Day'
              };
            };

            const today=dateOnly(new Date());

            const days=
              Array.from(
                {length:7},
                (_,i)=>
                  new Date(
                    today.getFullYear(),
                    today.getMonth(),
                    today.getDate()+i
                  )
              );

            const eventsForDay=(date:Date)=>
              (d.events||[])
                .filter((e:any)=>{
                  const start=
                    dateOnly(e.start_at);

                  const end=
                    e.end_at?
                      dateOnly(e.end_at):
                      start;

                  return (
                    date.getTime()>=start.getTime()&&
                    date.getTime()<=end.getTime()
                  );
                })
                .sort((a:any,b:any)=>{
                  const aInfo=
                    eventInfo(a,date);

                  const bInfo=
                    eventInfo(b,date);

                  if(aInfo.bar!==bInfo.bar)
                    return aInfo.bar?
                      -1:
                      1;

                  const startA=
                    new Date(a.start_at).getTime();

                  const startB=
                    new Date(b.start_at).getTime();

                  if(startA!==startB)
                    return startA-startB;

                  const endA=
                    a.end_at?
                      new Date(a.end_at).getTime():
                      Number.MAX_SAFE_INTEGER;

                  const endB=
                    b.end_at?
                      new Date(b.end_at).getTime():
                      Number.MAX_SAFE_INTEGER;

                  if(endA!==endB)
                    return endA-endB;

                  return String(a.title||'')
                    .localeCompare(
                      String(b.title||'')
                    );
                });

            const cutoff=
              new Date(
                today.getFullYear(),
                today.getMonth(),
                today.getDate()+7
              );

            const laterEvents=
              (d.events||[])
                .filter((e:any)=>{
                  const start=
                    dateOnly(e.start_at);

                  return start.getTime()>=cutoff.getTime();
                })
                .sort((a:any,b:any)=>{
                  const startA=
                    new Date(a.start_at).getTime();

                  const startB=
                    new Date(b.start_at).getTime();

                  if(startA!==startB)
                    return startA-startB;

                  const endA=
                    a.end_at?
                      new Date(a.end_at).getTime():
                      Number.MAX_SAFE_INTEGER;

                  const endB=
                    b.end_at?
                      new Date(b.end_at).getTime():
                      Number.MAX_SAFE_INTEGER;

                  if(endA!==endB)
                    return endA-endB;

                  return String(a.title||'')
                    .localeCompare(
                      String(b.title||'')
                    );
                })
                .slice(0,3);

            return <>
              <div className="calendar-grid-wrap">
                <div className="calendar-grid">
                
                  {days.map(day=>
                    <div
                      className="calendar-weekday"
                      key={'weekday-'+dateKey(day)}
                    >
                      {day.toLocaleDateString(
                        'en-US',
                        {
                          weekday:'short'
                        }
                      )}
                    </div>
                  )}
                
                  {days.map((day,index)=>{
                    const events=
                      eventsForDay(day);
                  
                    return <div
                      className="calendar-day calendar-day-current"
                      key={dateKey(day)}
                    >
                      <div className="calendar-day-number">
                        {index===0?
                          <span className="calendar-day-number-value">
                            {day.getDate()}
                          </span>:
                          day.getDate()
                        }
                      </div>
                
                      <div className="calendar-day-events">
                        {events.map((e:any)=>{
                          const info=
                            eventInfo(
                              e,
                              day
                            );
                
                          return <a
                            href={
                              '/calendar/'+e.id
                            }
                            className={
                              eventTypeClass(
                                e.event_type
                              )+
                              (
                                info.bar?
                                  ' calendar-event-bar':
                                  ' calendar-event-timed'
                              )
                            }
                            key={e.id}
                          >
                            <div className="calendar-event-title">
                              {e.title}
                            </div>
                
                            <div className="calendar-event-time">
                              {info.text}
                            </div>
                          </a>;
                        })}
                      </div>
                    </div>;
                  })}
                
                </div>
              </div>

              {laterEvents.length>0&&
                <div className="home-later-events">
                  {laterEvents.map((e:any)=>
                    <Link
                      to={'/calendar/'+e.id}
                      className={
                        eventTypeClass(
                          e.event_type
                        )+
                        ' home-later-event'
                      }
                      key={e.id}
                    >
                      <b>{e.title}</b>

                      <span>
                        {Number(e.all_day)?
                          'All Day':
                          `${new Date(e.start_at).toLocaleDateString(
                            'en-US',
                            {
                              month:'numeric',
                              day:'numeric'
                            }
                          )} · ${formatTime(e.start_at)}`
                        }
                      </span>
                    </Link>
                  )}
                </div>
              }
            </>;
          })()}
        </section>

        <section className="card">
          <h2>Recent Photos</h2>
          {d.recent.length?
            <div className="home-photo-grid">
              {d.recent.map((e:any)=>
                <Link
                  className="home-photo-card"
                  key={e.id}
                  to={'/photos/'+e.id}
                >
                  {e.photo&&
                    <img
                      className="home-photo-card-image"
                      src={'/files/'+e.photo}
                      alt=""
                    />
                  }

                  <div className="home-photo-card-date">
                    {new Date(
                      e.start_at
                    ).toLocaleDateString(
                      'en-US',
                      {
                        month:'numeric',
                        day:'numeric',
                        year:'numeric'
                      }
                    )}
                  </div>

                  <div
                    className={
                      'home-photo-card-title '+
                      eventTypeClass(
                        e.event_type
                      )
                    }
                  >
                    {e.title}
                  </div>
                </Link>
              )}
            </div>:
            <p className="muted">No photos.</p>
          }
        </section>
      </>
    }

{me&&
  <section className="card home-history-card">
<div className="home-section-head">
  <h2>History</h2>

  {editMode&&me?.permissions?.includes('HOME')&&
    <div className="home-section-controls">
      {editMode&&editingHistory&&
        <button
          type="button"
          className="home-add-button"
          aria-label="Add history entry"
          onClick={()=>{
            setHistoryYear('');
            setHistoryStatement('');
            setHistoryPriority('');
            setHistoryError('');
            setShowHistoryModal(true);
          }}
        >
          +
        </button>
      }

      <button
        type="button"
        className="button home-section-edit-button"
        aria-label={
          editingHistory?
            'Done editing history':
            'Edit history'
        }
        onClick={()=>{
          setEditingHistory(
            value=>!value
          );
        }}
      >
        {editingHistory?'Done':'Edit'}
      </button>
    </div>
  }
</div>

    {d.history?.length?
      (()=>{

        const groups:any[]=[];

        for(const entry of d.history){
          const year=Number(entry.year);

          let group=
            groups.find(
              x=>x.year===year
            );

          if(!group){
            group={
              year,
              entries:[]
            };

            groups.push(group);
          }

          group.entries.push(entry);
        }

        return groups.map(group=>
          <div
            className="home-history-year"
            key={group.year}
          >
            <h3>{group.year}</h3>

            {group.entries.map((entry:any)=>
              <div
                className="home-history-entry"
                key={entry.id}
              >
                <p>{entry.statement}</p>

                {editingHistory&&
                  <button
                    type="button"
                    className="home-history-delete-button"
                    aria-label={
                      `Delete history entry: ${entry.statement}`
                    }
                    onClick={async()=>{
                      if(!window.confirm(
                        'Delete this history entry?'
                      ))
                        return;

                      try{
                        await api(
                          `/admin/history/${entry.id}`,
                          {method:'DELETE'}
                        );

                        const fresh=
                          await api('/home');

                        setD(fresh);
                      }catch(e:any){
                        setHistoryError(
                          e?.message||
                          'Unable to delete the history entry.'
                        );
                      }
                    }}
                  >
                    −
                  </button>
                }
              </div>
            )}
          </div>
        );

      })():
      <p className="muted">
        There is no troop history currently listed.
      </p>
    }

    {historyError&&
      <p className="error">
        {historyError}
      </p>
    }
  </section>
}

{editMode&&canEditContact&&showContactModal&&
  <div
    className="modal-backdrop"
    onMouseDown={e=>{
      if(e.target===e.currentTarget)
        closeContactModal();
    }}
  >
    <div
      className="modal-card contact-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
    >
      <div className="modal-header">
        <h2 id="contact-modal-title">
          {editingContactItem?
            'Edit Contact':
            'Add Contact'}
        </h2>

        <button
          type="button"
          className="modal-close"
          aria-label="Close"
          onClick={closeContactModal}
        >
          ×
        </button>
      </div>

      <form
        className="form"
        onSubmit={saveContact}
      >
        <label>
          Title
          <input
            value={contactTitle}
            onChange={e=>
              setContactTitle(e.target.value)
            }
            required
            autoFocus
          />
        </label>

        <label>
          Contact
          <select
            value={contactType}
            onChange={e=>{
              const next=
                e.target.value as
                  'Email'|'Phone'|'Link';

              setContactType(next);

              if(next!=='Link')
                setContactLinkText('');
            }}
          >
            <option value="Email">Email</option>
            <option value="Phone">Phone</option>
            <option value="Link">Link</option>
          </select>
        </label>

        {contactType==='Email'&&
          <label>
            Email
            <input
              type="email"
              value={contactValue}
              onChange={e=>
                setContactValue(
                  e.target.value
                )
              }
              required
            />
          </label>
        }

        {contactType==='Phone'&&
          <label>
            Phone
            <input
              type="tel"
              inputMode="numeric"
              maxLength={14}
              value={formatPhone(contactValue)}
              onChange={e=>
                setContactValue(
                  formatPhone(
                    e.target.value
                  )
                )
              }
              required
            />
          </label>
        }

        {contactType==='Link'&&
          <>
            <label>
              Link
              <input
                type="url"
                value={contactValue}
                onChange={e=>
                  setContactValue(
                    e.target.value
                  )
                }
                placeholder="https://"
                required
              />
            </label>

            <label>
              Link Text
              <input
                value={contactLinkText}
                onChange={e=>
                  setContactLinkText(
                    e.target.value
                  )
                }
                required
              />
            </label>
          </>
        }

        <fieldset className="contact-role-fieldset">
          <legend>Visible To</legend>

          <div className="contact-role-list">
            {[
              'Guest',
              'Youth',
              'Adult',
              'Adult Leader',
              'Administrator'
            ].map(role=>
              <label
                className="contact-role-option"
                key={role}
              >
                <input
                  type="checkbox"
                  checked={
                    !!contactRoles[role]
                  }
                  onChange={e=>
                    setContactRoles(current=>({
                      ...current,
                      [role]:
                        e.target.checked
                    }))
                  }
                />
                <span>{role}</span>
              </label>
            )}
          </div>
        </fieldset>

        {contactError&&
          <p className="error">
            {contactError}
          </p>
        }

        <div className="button-row">
          <button
            type="submit"
            className="primary"
          >
            {editingContactItem?
              'Save Changes':
              'Add Contact'}
          </button>

          <button
            type="button"
            onClick={closeContactModal}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
}
      
        {showAnnouncementModal&&
      <div
        className="modal-backdrop"
        onMouseDown={e=>{
          if(e.target===e.currentTarget)
            setShowAnnouncementModal(false);
        }}
      >
        <div
          className="modal-card announcement-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="announcement-modal-title"
        >
          <div className="modal-header">
<h2 id="announcement-modal-title">
  {editingAnnouncement?'Edit Announcement':'Add Announcement'}
</h2>

            <button
              type="button"
              className="modal-close"
              aria-label="Close"
onClick={()=>{
  setEditingAnnouncement(null);
  setAnnouncementTitle('');
  setAnnouncementBody('');
  setAnnouncementError('');
  setShowAnnouncementModal(false);
}}
            >
              ×
            </button>
          </div>

          <form
            className="form"
            onSubmit={async e=>{
              e.preventDefault();
              setAnnouncementError('');

              try{
if(editingAnnouncement){
  await api(
    `/admin/announcements/${editingAnnouncement.id}`,
    {
      method:'PUT',
      headers:{
        'Content-Type':'application/json'
      },
      body:JSON.stringify({
        title:announcementTitle,
        body:announcementBody
      })
    }
  );
}else{
  await post(
    '/admin/announcements',
    {
      title:announcementTitle,
      body:announcementBody
    }
  );
}

                const fresh=await api('/home');
                setD(fresh);

                setShowAnnouncementModal(false);
                setEditingAnnouncement(null);
                setAnnouncementTitle('');
                setAnnouncementBody('');
              }catch(e:any){
                setAnnouncementError(
                  e?.message||
                  (
                    editingAnnouncement?
                      'Unable to update the announcement.':
                      'Unable to add the announcement.'
                  )
                );
              }
            }}
          >
            <label>
              Title
              <input
                value={announcementTitle}
                onChange={e=>
                  setAnnouncementTitle(e.target.value)
                }
                required
              />
            </label>

            <label>
              Body
              <textarea
                value={announcementBody}
                onChange={e=>
                  setAnnouncementBody(e.target.value)
                }
                rows={8}
                required
              />
            </label>

            {announcementError&&
              <p className="error">
                {announcementError}
              </p>
            }

            <div className="button-row">
<button
  type="submit"
  className="primary"
>
  {editingAnnouncement?
    'Save Changes':
    'Add Announcement'}
</button>

<button
  type="button"
  onClick={()=>{
    setEditingAnnouncement(null);
    setAnnouncementTitle('');
    setAnnouncementBody('');
    setAnnouncementError('');
    setShowAnnouncementModal(false);
  }}
>
  Cancel
</button>
            </div>
          </form>
        </div>
      </div>
    }

    {showHistoryModal&&
  <div
    className="modal-backdrop"
    onMouseDown={e=>{
      if(e.target===e.currentTarget)
        setShowHistoryModal(false);
    }}
  >
    <div
      className="modal-card announcement-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
    >
      <div className="modal-header">
        <h2 id="history-modal-title">
          Add History Entry
        </h2>

        <button
          type="button"
          className="modal-close"
          aria-label="Close"
          onClick={()=>{
            setHistoryError('');
            setShowHistoryModal(false);
          }}
        >
          ×
        </button>
      </div>

      <form
        className="form"
        onSubmit={async e=>{
          e.preventDefault();
          setHistoryError('');

          try{
            await post(
              '/admin/history',
              {
                year:Number(historyYear),
                statement:historyStatement,
                priority:Number(historyPriority)
              }
            );

            const fresh=await api('/home');
            setD(fresh);

            setHistoryYear('');
            setHistoryStatement('');
            setHistoryPriority('');
            setShowHistoryModal(false);
          }catch(e:any){
            setHistoryError(
              e?.message||
              'Unable to add the history entry.'
            );
          }
        }}
      >
        <label>
          Year
          <input
            type="number"
            min="1"
            step="1"
            value={historyYear}
            onChange={e=>
              setHistoryYear(e.target.value)
            }
            required
          />
        </label>

        <label>
          Event
          <textarea
            value={historyStatement}
            onChange={e=>
              setHistoryStatement(e.target.value)
            }
            rows={5}
            required
          />
        </label>

        <label>
          Priority
          <input
            type="number"
            min="1"
            max="100"
            step="1"
            value={historyPriority}
            onChange={e=>
              setHistoryPriority(e.target.value)
            }
            required
          />
        </label>

        {historyError&&
          <p className="error">
            {historyError}
          </p>
        }

        <div className="button-row">
          <button
            type="submit"
            className="primary"
          >
            Add History Entry
          </button>

          <button
            type="button"
            onClick={()=>{
              setHistoryError('');
              setShowHistoryModal(false);
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
}
  </Page>
}

function PasswordField({
  label,
  value,
  onChange,
  autoComplete
}:{
  label:string;
  value:string;
  onChange:(value:string)=>void;
  autoComplete:string;
}){
  const [visible,setVisible]=useState(false);

  return (
    <label>
      {label}

      <div className="password-input-wrap">
        <input
          type={visible?'text':'password'}
          value={value}
          onChange={e=>
            onChange(e.target.value)
          }
          autoComplete={autoComplete}
        />

        <button
          type="button"
          className="password-input-toggle"
          aria-label={
            visible?
              'Hide password':
              'Show password'
          }
          aria-pressed={visible}
          onClick={()=>
            setVisible(
              current=>!current
            )
          }
        >
          {visible?
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M3 3l18 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M10.6 5.1C11.05 5.03 11.52 5 12 5c6 0 10 7 10 7a17.9 17.9 0 0 1-3.12 3.55M6.24 6.24C3.5 7.76 2 12 2 12s3.5 7 10 7c1.08 0 2.08-.18 3-.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9.88 9.88a3 3 0 1 0 4.24 4.24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>:
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx="12"
                cy="12"
                r="3"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
          }
        </button>
      </div>
    </label>
  );
}

function Login({setMe}:{setMe:(x:any)=>void}){
  const [u,setU]=useState('');
  const [p,setP]=useState('');
  const [rememberMe,setRememberMe]=useState(true);
  const [err,setErr]=useState('');
  const nav=useNavigate();

  return <Page title="Log In">
    <form
      className="form narrow"
      onSubmit={async e=>{
        e.preventDefault();
        try{
          await post(
            '/login',
            {
              username:u,
              password:p,
              rememberMe
            }
          );
          const x=await api('/me');
          setMe(x.user);
          nav('/');
        }catch(e:any){
          setErr(e.message)
        }
      }}
    >
      <label>
        Username
        <input
          value={u}
          onChange={e=>setU(e.target.value)}
          autoComplete="username"
        />
      </label>

      <PasswordField
        label="Password"
        value={p}
        onChange={setP}
        autoComplete="current-password"
      />

      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={rememberMe}
          onChange={e=>
            setRememberMe(e.target.checked)
          }
        />
        Remember Me
      </label>
      
      {err&&<p className="error">{err}</p>}

      <button className="primary">Log In</button>
    </form>
  </Page>
}

function Claim(){
  const token=decodeURIComponent(
    location.pathname.split('/').pop()||''
  );

  const [mode,setMode]=useState<
    'create'|'reset'|null
  >(null);

  const [username,setUsername]=useState('');
  const [pw,setPw]=useState('');
  const [ok,setOk]=useState(false);
  const [err,setErr]=useState('');

  useEffect(()=>{
    api(
      '/claim?token='+
      encodeURIComponent(token)
    )
      .then((x:any)=>{
        setMode(x.mode);

        if(x.username)
          setUsername(x.username);
      })
      .catch((e:any)=>
        setErr(e.message)
      );
  },[]);

  return <Page
    title={
      mode==='reset'?
        'Reset Password':
        'Claim Account'
    }
  >
    <form
      className="form narrow"
      onSubmit={async e=>{
        e.preventDefault();

        try{
          const r=await post(
            '/claim',
            {
              token,
              username,
              password:pw
            }
          );

          setMode(r.mode);
          setOk(true);
        }catch(e:any){
          setErr(e.message);
        }
      }}
    >
      {ok?
        <p>
          {mode==='reset'?
            'Your password has been reset. You can now log in.':
            'Your account has been created. You can now log in.'
          }
        </p>:
        <>
          {mode!=='reset'&&
            <label>
              Username
              <input
                value={username}
                onChange={e=>
                  setUsername(e.target.value)
                }
                autoComplete="username"
              />
            </label>
          }

          {mode==='reset'&&
            <label>
              Username
              <input
                value={username}
                readOnly
              />
            </label>
          }

          <PasswordField
            label={
              mode==='reset'?
                'New Password':
                'Password'
            }
            value={pw}
            onChange={setPw}
            autoComplete="new-password"
          />

          {err&&
            <p className="error">
              {err}
            </p>
          }

          <button className="primary">
            {mode==='reset'?
              'Reset Password':
              'Create Account'
            }
          </button>
        </>
      }
    </form>
  </Page>
}

function UpdateInfo({me}:{me:any}){
  const [rows,setRows]=useState<any[]>([]);
  const [values,setValues]=useState<Record<number,any>>({});
  const [error,setError]=useState('');
  const [saved,setSaved]=useState(false);

  const load=async()=>{
    try{
      const x=await api('/update-info');

      const members=x.members||[];

      setRows(members);

      const next:any={};

      members.forEach((m:any)=>{
        next[m.id]={
          phone:m.phone||'',
          email:m.email||'',
          street:m.street||'',
          town:m.town||'',
          zip:m.zip||''
        };
      });

      setValues(next);
    }catch(e:any){
      setError(e.message);
    }
  };

  useEffect(()=>{
    if(me)
      load();
  },[me]);

  const formatPhone=(value:string)=>{
    const digits=
      value
        .replace(/\D/g,'')
        .slice(0,10);

    if(!digits)
      return '';

    if(digits.length<=3)
      return `(${digits}`;

    if(digits.length<=6)
      return `(${digits.slice(0,3)}) ${digits.slice(3)}`;

    return `(${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6)}`;
  };

  const suffixRank=(suffix:string)=>{
    const value=
      String(suffix||'')
        .trim()
        .toUpperCase();

    if(value==='SR.')
      return 0;

    if(value==='JR.')
      return 1;

    const roman:any={
      I:2,
      II:3,
      III:4,
      IV:5,
      V:6,
      VI:7,
      VII:8,
      VIII:9,
      IX:10,
      X:11
    };

    if(value in roman)
      return roman[value];

    return 100;
  };

  const displayName=(m:any)=>{
    return [
      m.prefix,
      m.first_name,
      m.middle_name,
      m.last_name,
      m.suffix
    ]
      .map((x:any)=>String(x||'').trim())
      .filter(Boolean)
      .join(' ');
  };

  const sortedRows=
    [...rows].sort((a:any,b:any)=>
      String(a.last_name||'').localeCompare(
        String(b.last_name||'')
      )||
      String(a.first_name||'').localeCompare(
        String(b.first_name||'')
      )||
      String(a.middle_name||'').localeCompare(
        String(b.middle_name||'')
      )||
      suffixRank(a.suffix)-
      suffixRank(b.suffix)
    );

  if(!me)
    return <Login setMe={()=>{}}/>;

  return <Page title="Update Info">

    {error&&
      <p className="error">{error}</p>
    }

    {sortedRows.map((member:any)=>
      <section
        className="update-info-member"
        key={member.id}
      >
        <h2>{displayName(member)}</h2>

        <div className="member-form-card">
          <div className="member-info-grid">
            <label>
              Phone
              <input
                type="tel"
                inputMode="numeric"
                maxLength={14}
                value={formatPhone(
                  values[member.id]?.phone||''
                )}
                onChange={e=>
                  setValues({
                    ...values,
                    [member.id]:{
                      ...values[member.id],
                      phone:formatPhone(
                        e.target.value
                      )
                    }
                  })
                }
              />
            </label>

            <label>
              Email
              <input
                type="email"
                value={
                  values[member.id]?.email||''
                }
                onChange={e=>
                  setValues({
                    ...values,
                    [member.id]:{
                      ...values[member.id],
                      email:e.target.value
                    }
                  })
                }
              />
            </label>
          </div>

          <div className="member-address-grid update-info-address-grid">
            <label>
              Street Address
              <input
                value={
                  values[member.id]?.street||''
                }
                onChange={e=>
                  setValues({
                    ...values,
                    [member.id]:{
                      ...values[member.id],
                      street:e.target.value
                    }
                  })
                }
              />
            </label>

            <label>
              Town
              <input
                value={
                  values[member.id]?.town||''
                }
                onChange={e=>
                  setValues({
                    ...values,
                    [member.id]:{
                      ...values[member.id],
                      town:e.target.value
                    }
                  })
                }
              />
            </label>

            <label>
              ZIP Code
              <input
                value={
                  values[member.id]?.zip||''
                }
                onChange={e=>
                  setValues({
                    ...values,
                    [member.id]:{
                      ...values[member.id],
                      zip:e.target.value
                    }
                  })
                }
              />
            </label>
          </div>
        </div>
      </section>
    )}

    <div className="button-row">
      <button
        className="primary"
        onClick={async()=>{
          setError('');

          try{
            await put(
              '/update-info',
              {
                members:sortedRows.map(
                  (member:any)=>({
                    id:member.id,
                    ...(values[member.id]||{})
                  })
                )
              }
            );

            setSaved(true);

            window.setTimeout(()=>{
              setSaved(false);
            },2000);
          }catch(e:any){
            setError(e.message);
          }
        }}
      >
        Save
      </button>
    </div>

    {saved&&
      <div className="toast">
        Saved
      </div>
    }

  </Page>
}

function Eagles({
  me,
  editMode
}:{
  me:any,
  editMode:boolean
}){
  const navigateResources=useNavigate();
  const [q,setQ]=useState('');
  const [rows,setRows]=useState<any[]>([]);
  const [error,setError]=useState('');
  const [loaded,setLoaded]=useState(false);

  const [editing,setEditing]=useState(false);
  const [showAdd,setShowAdd]=useState(false);

  const [eagleYear,setEagleYear]=useState('');
  const [firstName,setFirstName]=useState('');
  const [middleName,setMiddleName]=useState('');
  const [lastName,setLastName]=useState('');
  const [suffix,setSuffix]=useState('');
  const [modalError,setModalError]=useState('');

  const [draggedId,setDraggedId]=
    useState<number|null>(null);

  const eagleGridRef=
  useRef<HTMLDivElement|null>(null);

const [
  eagleCardMinWidth,
  setEagleCardMinWidth
]=useState(210);

const [
  eagleCardMeasured,
  setEagleCardMeasured
]=useState(false);

  const canEdit=
    !!me?.isAdministrator||
    !!me?.permissions?.includes('EAGLE');

  useEffect(()=>{
    if(!editMode){
      setEditing(false);
      setShowAdd(false);
    }
  },[editMode]);

  useEffect(()=>{
    const grid=
      eagleGridRef.current;
  
    if(!grid)
      return;
  
    const measure=()=>{
if(
  window.matchMedia(
    '(max-width:800px)'
  ).matches
){
  setEagleCardMinWidth(0);
  setEagleCardMeasured(true);
  return;
}
  
      const cards=
        Array.from(
          grid.querySelectorAll(
            '.eagle-year-card'
          )
        ) as HTMLElement[];
  
      if(!cards.length)
        return;
  
        const measurements=
          cards.map(card=>{
            const clone =
              card.cloneNode(true) as HTMLElement;
  
          clone.style.position=
            'absolute';
  
          clone.style.visibility=
            'hidden';
  
          clone.style.width=
            'max-content';
  
          clone.style.minWidth=
            'max-content';
  
          clone.style.maxWidth=
            'none';
  
          clone.style.left=
            '-100000px';
  
          clone.style.top=
            '0';
  
          clone.style.boxSizing=
            'border-box';
  
          clone.style.whiteSpace=
            'nowrap';
  
          clone.querySelectorAll(
            '.eagle-entry-name'
          ).forEach(
            node=>{
              const el=
                node as HTMLElement;
  
              el.style.whiteSpace=
                'nowrap';
  
              el.style.overflowWrap=
                'normal';
            }
          );
  
          document.body.appendChild(
            clone
          );
  
          const width=
            Math.ceil(
              clone.getBoundingClientRect()
                .width
            );
  
          clone.remove();
  
          return width;
        });
  
      const widest=
        Math.max(
          210,
          ...measurements
        );
  
      setEagleCardMinWidth(
        widest
      );
      
      setEagleCardMeasured(true);
    };
  
    measure();
  
    const observer=
      new ResizeObserver(
        measure
      );
  
    observer.observe(grid);
  
    window.addEventListener(
      'resize',
      measure
    );
  
    return()=>{
      observer.disconnect();
  
      window.removeEventListener(
        'resize',
        measure
      );
    };
  },[
    rows,
    editing,
    q
  ]);

  const load=async()=>{
    try{
      setLoaded(false);
      setError('');

      const x=await api(
        '/eagles'+
        (
          q?
            `?q=${encodeURIComponent(q)}`:
            ''
        )
      );

      setRows(x.eagles??[]);
      setLoaded(true);
    }catch(e:any){
      setError(
        e?.message||
        'Unable to load Eagle Scouts.'
      );
    }
  };

  useEffect(()=>{
    load();
  },[q]);

  const formatName=(e:any)=>{
    return [
      e.first_name,
      e.middle_name,
      e.last_name,
      e.suffix
    ]
      .map(
        (x:any)=>
          String(x||'').trim()
      )
      .filter(Boolean)
      .join(' ');
  };

  const groups=new Map<number,any[]>();

  for(const eagle of rows){
    const year=
      Number(eagle.eagle_year);

    if(!groups.has(year))
      groups.set(year,[]);

    groups.get(year)!.push(eagle);
  }

  for(const list of groups.values()){
    list.sort(
      (a:any,b:any)=>
        Number(b.eagle_number)-
        Number(a.eagle_number)
    );
  }

  const orderedYears=
    Array.from(groups.keys())
      .sort((a,b)=>b-a);

  const openAdd=()=>{
    setEagleYear('');
    setFirstName('');
    setMiddleName('');
    setLastName('');
    setSuffix('');
    setModalError('');
    setShowAdd(true);
  };

  const closeAdd=()=>{
    setShowAdd(false);
    setModalError('');
  };

  const reorderEagles=async(
    targetId:number,
    targetYear:number
  )=>{
    if(draggedId==null)
      return;

    if(draggedId===targetId){
      setDraggedId(null);
      return;
    }

    if(q){
      setDraggedId(null);
      return;
    }

    const ordered=
      [...rows]
        .sort(
          (a:any,b:any)=>
            Number(b.eagle_number)-
            Number(a.eagle_number)
        );

    const fromIndex=
      ordered.findIndex(
        (e:any)=>
          Number(e.id)===
          draggedId
      );

    const targetIndex=
      ordered.findIndex(
        (e:any)=>
          Number(e.id)===
          targetId
      );

    if(
      fromIndex<0||
      targetIndex<0
    ){
      setDraggedId(null);
      return;
    }

    const [
      moved
    ]=ordered.splice(
      fromIndex,
      1
    );

    moved.eagle_year=
      targetYear;

    const insertIndex=
      ordered.findIndex(
        (e:any)=>
          Number(e.id)===
          targetId
      );

    ordered.splice(
      insertIndex,
      0,
      moved
    );

    try{
      await put(
        '/admin/eagles/order',
        {
          items:ordered.map(
            (e:any)=>({
              id:Number(e.id),
              eagle_year:Number(
                e.eagle_year
              )
            })
          )
        }
      );

      await load();
    }catch(e:any){
      setError(
        e?.message||
        'Unable to reorder Eagle Scouts.'
      );
    }finally{
      setDraggedId(null);
    }
  };

  const moveToYear=async(
    year:number,
    yearEagles:any[]
  )=>{
    if(
      draggedId==null||
      !yearEagles.length
    ){
      setDraggedId(null);
      return;
    }
  
    await reorderEagles(
      Number(yearEagles[0].id),
      year
    );
  };

  return <Page
    title="Eagle Scouts"
    actions={
      <div className="eagle-page-actions">
        <button
          type="button"
          className="button eagle-edit-button"
          onClick={()=>{
            navigateResources('/eagles/resources');
          }}
        >
          Resources
        </button>
    
        {editMode&&canEdit&&
          <>
            <button
              type="button"
              className="button eagle-edit-button"
              onClick={()=>{
                setDraggedId(null);
                setEditing(value=>!value);
              }}
            >
              {editing?'Done':'Edit'}
            </button>
    
            {editing&&
              <button
                type="button"
                className="home-add-button"
                aria-label="Add Eagle Scout"
                onClick={openAdd}
              >
                +
              </button>
            }
          </>
        }
      </div>
    }
  >
    <div className="eagle-search-row">
      <input
        type="search"
        className="search eagle-search"
        placeholder="Search"
        aria-label="Search"
        value={q}
        onChange={e=>
          setQ(e.target.value)
        }
      />

      {editing&&q&&
        <span className="eagle-search-note">
          Clear search to reorder Eagles.
        </span>
      }
    </div>

    {error&&
      <p className="error">
        {error}
      </p>
    }

    {loaded&&(
      groups.size?
<div
  ref={eagleGridRef}
  className="eagle-year-grid"
  style={{
    ...(eagleCardMinWidth?
      {
        '--eagle-card-min-width':
          `${eagleCardMinWidth}px`
      }:
      {}),
    visibility:
      eagleCardMeasured?
        'visible':
        'hidden'
  } as React.CSSProperties}
>
          {orderedYears.map(
            year=>{
              const eagles=
                groups.get(year)??[];

              return (
                <section
                  className="card eagle-year-card"
                  key={year}
                  onDragOver={e=>{
                    if(
                      !editing||
                      !!q||
                      draggedId==null
                    )
                      return;

                    e.preventDefault();
                    e.dataTransfer.dropEffect=
                      'move';
                  }}
                  onDrop={async e=>{
                    e.preventDefault();

                    if(
                      !editing||
                      !!q||
                      draggedId==null
                    )
                      return;

                    await moveToYear(
                      year,
                      eagles
                    );
                  }}
                >
                  <h2 className="eagle-year-title">
                    {year}
                  </h2>

                  <div className="eagle-list">
                    {eagles.map(
                      (e:any)=>
                        <div
                          className={
                            'eagle-entry'+
                            (
                              draggedId===
                              Number(e.id)?
                                ' dragging':
                                ''
                            )
                          }
                          key={e.id}
                          draggable={
                            editing&&!q
                          }
                          onDragStart={event=>{
                            if(
                              !editing||
                              q
                            )
                              return;

                            setDraggedId(
                              Number(e.id)
                            );

                            event.dataTransfer.effectAllowed=
                              'move';

                            event.dataTransfer.setData(
                              'text/plain',
                              String(e.id)
                            );
                          }}
                          onDragEnd={()=>{
                            setDraggedId(null);
                          }}
                          onDragOver={event=>{
                            if(
                              !editing||
                              q||
                              draggedId==null||
                              draggedId===
                                Number(e.id)
                            )
                              return;

                            event.preventDefault();
                            event.dataTransfer.dropEffect=
                              'move';
                          }}
                          onDrop={async event=>{
                            event.preventDefault();
                            event.stopPropagation();

                            if(
                              !editing||
                              q||
                              draggedId==null
                            )
                              return;

                            await reorderEagles(
                              Number(e.id),
                              Number(e.eagle_year)
                            );
                          }}
                        >
                          <div className="eagle-entry-name">
                            {editing&&
                              <span className="eagle-drag-handle">
                                ⋮⋮
                              </span>
                            }

                            <span className="eagle-number">
                              {e.eagle_number}.
                            </span>

                            <span>
                              {formatName(e)}
                            </span>
                          </div>

                          {editing&&
                            <button
                              type="button"
                              className="eagle-delete-button"
                              aria-label={
                                `Delete Eagle Scout ${formatName(e)}`
                              }
                              onClick={async()=>{
                                if(
                                  !window.confirm(
                                    `Delete Eagle Scout ${formatName(e)}?`
                                  )
                                )
                                  return;

                                try{
                                  setError('');

                                  await api(
                                    `/admin/eagles/${e.id}`,
                                    {
                                      method:'DELETE'
                                    }
                                  );

                                  await load();
                                }catch(error:any){
                                  setError(
                                    error?.message||
                                    'Unable to delete Eagle Scout.'
                                  );
                                }
                              }}
                            >
                              −
                            </button>
                          }
                        </div>
                    )}
                  </div>
                </section>
              );
            }
          )}
        </div>:
        <p className="muted">
          {q?
            'No Eagle Scouts match your search.':
            'No Eagle Scouts are currently listed.'
          }
        </p>
    )}

    {showAdd&&
      <div
        className="modal-backdrop"
        onMouseDown={e=>{
          if(
            e.target===
            e.currentTarget
          )
            closeAdd();
        }}
      >
        <div
          className="modal-card eagle-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="eagle-modal-title"
        >
          <div className="modal-header">
            <h2 id="eagle-modal-title">
              Add Eagle Scout
            </h2>

            <button
              type="button"
              className="modal-close"
              aria-label="Close"
              onClick={closeAdd}
            >
              ×
            </button>
          </div>

          <form
            className="form eagle-form"
            onSubmit={async e=>{
              e.preventDefault();
              setModalError('');

              if(!firstName.trim()){
                setModalError(
                  'First name is required.'
                );
                return;
              }

              if(!lastName.trim()){
                setModalError(
                  'Last name is required.'
                );
                return;
              }

              if(eagleYear.trim()){
                const year=
                  Number(eagleYear);

                if(
                  !Number.isInteger(year)||
                  year<1
                ){
                  setModalError(
                    'Year must be a valid whole number.'
                  );
                  return;
                }
              }

              try{
                await post(
                  '/admin/eagles',
                  {
                    eagle_year:eagleYear,
                    first_name:firstName,
                    middle_name:middleName,
                    last_name:lastName,
                    suffix
                  }
                );

                await load();
                closeAdd();
              }catch(e:any){
                setModalError(
                  e?.message||
                  'Unable to add Eagle Scout.'
                );
              }
            }}
          >
            <label>
              Year
              <input
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={eagleYear}
                onChange={e=>
                  setEagleYear(
                    e.target.value
                  )
                }
              />
            </label>

            <div className="eagle-form-row">
              <label>
                First
                <input
                  value={firstName}
                  onChange={e=>
                    setFirstName(
                      e.target.value
                    )
                  }
                  required
                />
              </label>

              <label>
                Middle
                <input
                  value={middleName}
                  onChange={e=>
                    setMiddleName(
                      e.target.value
                    )
                  }
                />
              </label>
            </div>

            <div className="eagle-form-row">
              <label>
                Last
                <input
                  value={lastName}
                  onChange={e=>
                    setLastName(
                      e.target.value
                    )
                  }
                  required
                />
              </label>

              <label>
                Suffix
                <input
                  value={suffix}
                  onChange={e=>
                    setSuffix(
                      e.target.value
                    )
                  }
                />
              </label>
            </div>

            {modalError&&
              <p className="error">
                {modalError}
              </p>
            }

            <div className="button-row">
              <button
                type="submit"
                className="primary"
              >
                Add Eagle Scout
              </button>

              <button
                type="button"
                onClick={closeAdd}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  </Page>
}

const eagleInstructionResources=[
  {
    key:'project_instructions',
    label:'Project Instructions'
  },
  {
    key:'workbook',
    label:'Workbook'
  },
  {
    key:'application',
    label:'Application'
  },
  {
    key:'court_of_honor_instructions',
    label:'Court of Honor Instructions'
  }
] as const;

type EagleResourceSource=
  'upload'|'url'|'none';

type EagleResourceDraft={
  sourceType:EagleResourceSource;
  url:string;
  file:File|null;
};

type EagleDignitaryGroup='core'|'local'|'national';

type EagleDignitaryRecord={
  id:number;
  organization:string;
  title:string;
  name:string;
  expiration_date:string|null;
  group_key:EagleDignitaryGroup;
  display_order:number;
  contact_type:'website'|'email'|'phone'|'address'|null;
  contact_value:string;
  street_address_1:string;
  street_address_2:string;
  city:string;
  state:string;
  zip:string;
  towns:string[];
};

type EagleDignitaryDraft=
  Omit<EagleDignitaryRecord,'id'|'display_order'>;

type EagleDignitaryOptions={
  scouts:any[];
  towns:string[];
};

const eagleDignitaryBlank=(
  group:EagleDignitaryGroup='local'
):EagleDignitaryDraft=>({
  organization:'',
  title:'',
  name:'',
  expiration_date:null,
  group_key:group,
  contact_type:'website',
  contact_value:'',
  street_address_1:'',
  street_address_2:'',
  city:'',
  state:'',
  zip:'',
  towns:[]
});

const eagleDignitaryTitle=(row:any)=>
  [row.organization,row.title,row.name]
    .map((value:any)=>String(value||'').trim())
    .filter(Boolean)
    .join(' · ');

const eagleDignitaryScoutName=(scout:any)=>{
  const middle=String(scout?.middle_name||'').trim();

  return [
    scout?.prefix,
    scout?.first_name,
    middle?`${middle.charAt(0)}.`:'',
    scout?.last_name,
    scout?.suffix
  ]
    .map((value:any)=>String(value||'').trim())
    .filter(Boolean)
    .join(' ');
};

const eagleDignitaryExpiry=(
  value:string|null|undefined
)=>{
  if(!value)return '';

  const today=new Date();
  today.setHours(0,0,0,0);

  const expiry=new Date(`${value}T00:00:00`);

  if(Number.isNaN(expiry.getTime()))return '';
  if(expiry<today)return 'expired';

  const limit=new Date(today);
  limit.setMonth(limit.getMonth()+2);

  if(expiry<=limit)return 'expiring';

  return '';
};

const eagleDignitaryIsExpired=(
  value:string|null|undefined
)=>{
  if(!value)return false;

  const today=new Date();

  const todayString=
    `${today.getFullYear()}-`+
    `${String(today.getMonth()+1).padStart(2,'0')}-`+
    `${String(today.getDate()).padStart(2,'0')}`;

  return value<todayString;
};

const eagleTownKey=(value:any)=>
  String(value||'').trim().toLocaleLowerCase();

function EagleDignitaryContact({
  row
}:{row:EagleDignitaryRecord}){
  const type=row.contact_type;

  if(type==='website'&&row.contact_value){
    return <a
      href={row.contact_value}
      target="_blank"
      rel="noreferrer"
    >
      {row.contact_value}
    </a>;
  }

  if(type==='email'&&row.contact_value){
    return <a href={`mailto:${row.contact_value}`}>
      {row.contact_value}
    </a>;
  }

  if(type==='phone'&&row.contact_value){
    const digits=row.contact_value.replace(/\D/g,'');

    const national=
      digits.length===11&&digits.startsWith('1')?
        digits.slice(1):
        digits;

    const shown=national.length===10?
      `(${national.slice(0,3)}) ${national.slice(3,6)}-${national.slice(6)}`:
      row.contact_value;

    const dial=national.length===10?
      `+1${national}`:
      `+${digits}`;

    return <a href={`tel:${dial}`}>{shown}</a>;
  }

  if(type==='address'){
    const lines=[
      row.street_address_1,
      row.street_address_2,
      [row.city,row.state]
        .map(x=>String(x||'').trim())
        .filter(Boolean)
        .join(', '),
      row.zip
    ]
      .map(x=>String(x||'').trim())
      .filter(Boolean);

    return lines.length?
      <span className="eagle-dignitary-address">
        {lines.map((line,index)=>
          <React.Fragment key={`${line}-${index}`}>
            {index>0&&<br/>}
            {line}
          </React.Fragment>
        )}
      </span>:
      <span className="muted">No contact details</span>;
  }

  return <span className="muted">No contact details</span>;
}

function EagleDignitariesPanel({
  mode,
  canEdit,
  onDirtyChange
}:{
  mode:'form'|'update';
  canEdit:boolean;
  onDirtyChange:(dirty:boolean)=>void;
}){
  const [rows,setRows]=
    useState<EagleDignitaryRecord[]>([]);

  const [options,setOptions]=
    useState<EagleDignitaryOptions>({
      scouts:[],
      towns:[]
    });

  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');

  const [draft,setDraft]=
    useState<EagleDignitaryDraft>(
      eagleDignitaryBlank()
    );

  const [editingId,setEditingId]=
    useState<number|null>(null);

  const [creating,setCreating]=useState(false);
  const [dirty,setDirty]=useState(false);
  const [draggedId,setDraggedId]=
    useState<number|null>(null);

  const [selectedScoutId,setSelectedScoutId]=
    useState('');

  const [extraTowns,setExtraTowns]=
    useState<string[]>([]);

  const [selectedLocalIds,setSelectedLocalIds]=
    useState<number[]>([]);

  const [selectedNationalIds,setSelectedNationalIds]=
    useState<number[]>([]);

  const previousMode=useRef(mode);

  const reportDirty=(value:boolean)=>{
    setDirty(value);
    onDirtyChange(value);
  };

  const refreshRows=async()=>{
    const result=
      await api<{
        dignitaries:EagleDignitaryRecord[]
      }>('/eagle-resources/dignitaries');

    setRows(
      (result.dignitaries||[]).map(row=>({
        ...row,
        towns:Array.isArray(row.towns)?row.towns:[]
      }))
    );
  };

  const load=async()=>{
    const [result,optionResult]=await Promise.all([
      api<{
        dignitaries:EagleDignitaryRecord[]
      }>('/eagle-resources/dignitaries'),

      api<EagleDignitaryOptions>(
        '/eagle-resources/dignitaries/options'
      )
    ]);

    setRows(
      (result.dignitaries||[]).map(row=>({
        ...row,
        towns:Array.isArray(row.towns)?row.towns:[]
      }))
    );

    setOptions({
      scouts:optionResult.scouts||[],
      towns:optionResult.towns||[]
    });
  };

  useEffect(()=>{
    load()
      .catch((e:any)=>
        setError(
          e?.message||'Unable to load dignitaries.'
        )
      )
      .finally(()=>setLoading(false));
  },[]);

  useEffect(()=>{
    if(previousMode.current!==mode){
      previousMode.current=mode;
      setCreating(false);
      setEditingId(null);
      reportDirty(false);
      setError('');
      setNotice('');
    }
  },[mode]);

  useEffect(
    ()=>()=>onDirtyChange(false),
    [onDirtyChange]
  );

  const editorOpen=creating||editingId!==null;

  const closeEditor=()=>{
    if(
      dirty&&
      !window.confirm(
        'You have unsaved changes. Discard them?'
      )
    )return;

    setCreating(false);
    setEditingId(null);
    reportDirty(false);
    setError('');
  };

  const openEditor=(
    row?:EagleDignitaryRecord,
    group:EagleDignitaryGroup='local'
  )=>{
    if(row){
      setDraft({
        organization:row.organization||'',
        title:row.title||'',
        name:row.name||'',
        expiration_date:row.expiration_date||null,
        group_key:row.group_key,
        contact_type:row.contact_type||'website',
        contact_value:row.contact_value||'',
        street_address_1:row.street_address_1||'',
        street_address_2:row.street_address_2||'',
        city:row.city||'',
        state:row.state||'',
        zip:row.zip||'',
        towns:[...(row.towns||[])]
      });

      setEditingId(row.id);
      setCreating(false);
    }else{
      setDraft(eagleDignitaryBlank(group));
      setEditingId(null);
      setCreating(true);
    }

    reportDirty(false);
    setError('');
    setNotice('');
  };

  const updateField=(key:string,value:any)=>{
    setDraft(previous=>({
      ...previous,
      [key]:value
    }));

    reportDirty(true);
    setError('');
    setNotice('');
  };

  const saveDraft=async(event:React.FormEvent)=>{
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');

    try{
      const payload={
        ...draft,
        expiration_date:draft.expiration_date||null,
        towns:draft.group_key==='local'?
          draft.towns:
          []
      };

      if(creating){
        await post(
          '/admin/eagle-resources/dignitaries',
          payload
        );
      }else if(editingId!==null){
        await put(
          `/admin/eagle-resources/dignitaries/${editingId}`,
          payload
        );
      }

      setCreating(false);
      setEditingId(null);
      reportDirty(false);

      await refreshRows();
      setNotice('Dignitary saved.');
    }catch(e:any){
      setError(
        e?.message||'Unable to save the dignitary.'
      );
    }finally{
      setBusy(false);
    }
  };

  const deleteRow=async(row:EagleDignitaryRecord)=>{
    if(!window.confirm(
      `Delete ${eagleDignitaryTitle(row)||'this dignitary'}?`
    ))return;

    setBusy(true);
    setError('');
    setNotice('');

    try{
      await api(
        `/admin/eagle-resources/dignitaries/${row.id}`,
        {method:'DELETE'}
      );

      await refreshRows();
      setNotice('Dignitary deleted.');
    }catch(e:any){
      setError(
        e?.message||'Unable to delete the dignitary.'
      );
    }finally{
      setBusy(false);
    }
  };

  const reorderRows=async(
    dragId:number,
    targetId:number|null,
    targetGroup:EagleDignitaryGroup
  )=>{
    if(targetId===dragId){
      setDraggedId(null);
      return;
    }

    const dragged=rows.find(row=>row.id===dragId);
    if(!dragged)return;

    const groups:Record<
      EagleDignitaryGroup,
      EagleDignitaryRecord[]
    >={
      core:rows.filter(
        row=>row.group_key==='core'&&row.id!==dragId
      ),
      local:rows.filter(
        row=>row.group_key==='local'&&row.id!==dragId
      ),
      national:rows.filter(
        row=>row.group_key==='national'&&row.id!==dragId
      )
    };

    const moved={
      ...dragged,
      group_key:targetGroup
    };

    const targetRows=groups[targetGroup];

    const targetIndex=targetId===null?
      targetRows.length:
      targetRows.findIndex(row=>row.id===targetId);

    targetRows.splice(
      targetIndex<0?targetRows.length:targetIndex,
      0,
      moved
    );

    const next:EagleDignitaryRecord[]=[];

    for(const group of ['core','local','national'] as const){
      groups[group].forEach((row,index)=>{
        next.push({
          ...row,
          group_key:group,
          display_order:index
        });
      });
    }

    setRows(next);
    setBusy(true);
    setError('');
    setNotice('');

    try{
      await put(
        '/admin/eagle-resources/dignitaries/order',
        {
          items:next.map(row=>({
            id:row.id,
            group_key:row.group_key,
            display_order:row.display_order
          }))
        }
      );

      await refreshRows();
    }catch(e:any){
      await refreshRows().catch(()=>setRows(rows));
      setError(
        e?.message||'Unable to save the dignitary order.'
      );
    }finally{
      setBusy(false);
      setDraggedId(null);
    }
  };

  const scout=options.scouts.find(
    person=>String(person.id)===selectedScoutId
  );

  const scoutTown=String(scout?.town||'').trim();

  const selectedTowns=[scoutTown,...extraTowns]
    .map(value=>String(value||'').trim())
    .filter(Boolean)
    .filter((value,index,all)=>
      all.findIndex(
        other=>eagleTownKey(other)===eagleTownKey(value)
      )===index
    );

  const exportDignitaries=async()=>{
  if(!selectedScoutId){
    setError('Choose a Scout first.');
    return;
  }

  setBusy(true);
  setError('');
  setNotice('');

  try{
    const response=await fetch(
      '/api/eagle-resources/dignitaries/export',
      {
        method:'POST',
        credentials:'include',
        headers:{
          'Content-Type':'application/json'
        },
        body:JSON.stringify({
          scout_id:Number(selectedScoutId),
          towns:selectedTowns,
          local_ids:selectedLocalIds,
          national_ids:selectedNationalIds
        })
      }
    );

    if(!response.ok){
      const result=await response.json().catch(()=>({}));

      throw new Error(
        result?.error||
        'Unable to generate the Dignitaries PDF.'
      );
    }

    const blob=await response.blob();
    const scout=options.scouts.find(
      person=>String(person.id)===selectedScoutId
    );

    const filePart=(value:any,fallback:string)=>
      String(value||fallback)
        .replace(/[^a-z0-9_-]+/gi,'-')
        .replace(/^-+|-+$/g,'')||fallback;

    const filename=
      `${filePart(scout?.last_name,'Scout')}-`+
      `${filePart(scout?.first_name,'Eagle')}.pdf`;

    const url=URL.createObjectURL(blob);
    const anchor=document.createElement('a');

    anchor.href=url;
    anchor.download=filename;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    window.setTimeout(
      ()=>URL.revokeObjectURL(url),
      1000
    );

    setNotice('Dignitaries PDF downloaded.');
  }catch(error:any){
    setError(
      error?.message||
      'Unable to generate the Dignitaries PDF.'
    );
  }finally{
    setBusy(false);
  }
};

  const activeRows=rows.filter(
    row=>!eagleDignitaryIsExpired(row.expiration_date)
  );

  const coreRows=activeRows.filter(
    row=>row.group_key==='core'
  );

  const localRows=activeRows.filter(
    row=>
      row.group_key==='local'&&
      row.towns.some(town=>
        selectedTowns.some(
          selected=>
            eagleTownKey(selected)===eagleTownKey(town)
        )
      )
  );

  const nationalRows=activeRows.filter(
    row=>row.group_key==='national'
  );

  const localIdsKey=localRows
    .map(row=>row.id)
    .join(',');

  const nationalIdsKey=nationalRows
    .map(row=>row.id)
    .join(',');

  useEffect(()=>{
    const valid=new Set(localRows.map(row=>row.id));

    setSelectedLocalIds(previous=>{
      const next=previous.filter(id=>valid.has(id));

      return next.length===previous.length?
        previous:
        next;
    });
  },[localIdsKey]);

  useEffect(()=>{
    const valid=new Set(nationalRows.map(row=>row.id));

    setSelectedNationalIds(previous=>{
      const next=previous.filter(id=>valid.has(id));

      return next.length===previous.length?
        previous:
        next;
    });
  },[nationalIdsKey]);

  const changeScout=(id:string)=>{
    setSelectedScoutId(id);
    setExtraTowns([]);
    setSelectedLocalIds([]);
    setSelectedNationalIds([]);
  };

  const addExtraTown=()=>
    setExtraTowns(previous=>[...previous,'']);

  const updateExtraTown=(index:number,value:string)=>{
    setExtraTowns(previous=>
      previous.map((town,i)=>i===index?value:town)
    );
  };

  const removeExtraTown=(index:number)=>
    setExtraTowns(previous=>
      previous.filter((_town,i)=>i!==index)
    );

  const renderFormContact=(row:EagleDignitaryRecord)=>
    <EagleDignitaryContact row={row}/>;

  const renderManagementRow=(row:EagleDignitaryRecord)=>{
    const expiryClass=
      eagleDignitaryExpiry(row.expiration_date);

    return <div
      key={row.id}
      className={
        `eagle-managed-dignitary`+
        `${draggedId===row.id?' dragging':''}`
      }
      draggable={canEdit&&!busy&&!editorOpen}
      data-dignitary-id={row.id}
      data-dignitary-group={row.group_key}
      onDragStart={event=>{
        if(!canEdit||editorOpen){
          event.preventDefault();
          return;
        }

        setDraggedId(row.id);
        event.dataTransfer.effectAllowed='move';
        event.dataTransfer.setData(
          'text/plain',
          String(row.id)
        );
      }}
      onDragEnd={()=>setDraggedId(null)}
      onDragOver={event=>{
        if(draggedId!==null){
          event.preventDefault();
          event.dataTransfer.dropEffect='move';
        }
      }}
      onDrop={event=>{
        event.preventDefault();
        event.stopPropagation();

        const id=draggedId||
          Number(event.dataTransfer.getData('text/plain'));

        if(id){
          void reorderRows(id,row.id,row.group_key);
        }
      }}
    >
      <span
        className="eagle-dignitary-drag-handle"
        aria-hidden="true"
        title="Drag to reorder or change group"
      >
        ⠿
      </span>

      <div className="eagle-managed-dignitary-info">
        <strong>
          {eagleDignitaryTitle(row)||'Unnamed dignitary'}
        </strong>

        {row.expiration_date&&
          <span className={`eagle-expiration-date ${expiryClass}`}>
            Expires {row.expiration_date}
          </span>
        }

        <div className="eagle-dignitary-contact-summary">
          {renderFormContact(row)}
        </div>

        {row.group_key==='local'&&row.towns.length>0&&
          <div className="eagle-dignitary-town-summary">
            Towns: {row.towns.join(', ')}
          </div>
        }
      </div>

      {canEdit&&
        <div className="eagle-managed-actions">
          <button
            type="button"
            className="button"
            disabled={busy||editorOpen}
            onClick={()=>openEditor(row)}
          >
            Edit
          </button>

          <button
            type="button"
            className="button eagle-dignitary-delete"
            disabled={busy||editorOpen}
            onClick={()=>void deleteRow(row)}
          >
            Delete
          </button>
        </div>
      }
    </div>;
  };

  if(loading){
    return <div className="card"><Loading/></div>;
  }

  if(mode==='form'){
    return <div className="eagle-dignitary-form-view">
      {error&&<p className="error">{error}</p>}

      <section className="card eagle-dignitary-scout-selector">
        <label>
          Scout
          <select
            value={selectedScoutId}
            onChange={event=>changeScout(event.target.value)}
          >
            <option value="">Choose a Scout</option>

            {options.scouts.map(person=>
              <option
                key={person.id}
                value={String(person.id)}
              >
                {eagleDignitaryScoutName(person)}
              </option>
            )}
          </select>
        </label>

        {selectedScoutId&&
          <div className="eagle-dignitary-town-picker">
            <div className="eagle-dignitary-town-row">
              <label>
                Scout's Town
                <input
                  value={
                    scoutTown||
                    'No town listed in member profile'
                  }
                  readOnly
                />
              </label>
            </div>

            {extraTowns.map((value,index)=>{
              const used=selectedTowns.map(eagleTownKey);

              const choices=options.towns.filter(town=>
                !used.includes(eagleTownKey(town))||
                eagleTownKey(town)===eagleTownKey(value)
              );

              return <div
                className="eagle-dignitary-town-row"
                key={`extra-town-${index}`}
              >
                <label>
                  Additional Town {index+1}

                  <select
                    value={value}
                    onChange={event=>
                      updateExtraTown(index,event.target.value)
                    }
                  >
                    <option value="">Choose a town</option>

                    {choices.map(town=>
                      <option key={town} value={town}>
                        {town}
                      </option>
                    )}
                  </select>
                </label>

                <button
                  type="button"
                  className="button eagle-town-remove"
                  aria-label={`Remove additional town ${index+1}`}
                  onClick={()=>removeExtraTown(index)}
                >
                  −
                </button>
              </div>;
            })}

            <button
              type="button"
              className="button eagle-town-add"
              onClick={addExtraTown}
              disabled={extraTowns.length>=options.towns.length}
            >
              + Add Town
            </button>

            {selectedTowns.length>0&&
              <p className="muted eagle-selected-town-summary">
                Applicable towns: {selectedTowns.join(', ')}
              </p>
            }
          </div>
        }
      </section>

      {!selectedScoutId?
        <p className="muted">
          Choose a Scout to preview the applicable invitations
          and correspondence.
        </p>:
        <>
          <section className="eagle-dignitary-preview-section eagle-dignitary-invitations">
            <h2>Invitations</h2>

            <h3>Core Invites</h3>

            {coreRows.length===0?
              <p className="muted">
                No active core invitations are configured.
              </p>:
              coreRows.map(row=>
                <article
                  className="eagle-dignitary-preview-row"
                  key={row.id}
                >
                  <strong>
                    {eagleDignitaryTitle(row)||'Unnamed dignitary'}
                  </strong>

                  <div className="eagle-dignitary-preview-contact">
                    {renderFormContact(row)}
                  </div>
                </article>
              )
            }

            <h3>Local Invites</h3>

            {localRows.length===0?
              <p className="muted">
                No active local invitations match the selected towns.
              </p>:
              localRows.map(row=>
                <label
                  className="eagle-dignitary-select-row"
                  key={row.id}
                >
                  <input
                    type="checkbox"
                    checked={selectedLocalIds.includes(row.id)}
                    onChange={event=>
                      setSelectedLocalIds(previous=>
                        event.target.checked?
                          [...previous,row.id]:
                          previous.filter(id=>id!==row.id)
                      )
                    }
                  />

                  <span>
                    <strong>
                      {eagleDignitaryTitle(row)||'Unnamed dignitary'}
                    </strong>

                    <span className="eagle-dignitary-preview-contact">
                      {renderFormContact(row)}
                    </span>
                  </span>
                </label>
              )
            }
          </section>

          <section className="eagle-dignitary-preview-section eagle-dignitary-correspondence">
            <h2>Correspondence</h2>

            {nationalRows.length===0?
              <p className="muted">
                No active national correspondence records are configured.
              </p>:
              nationalRows.map(row=>
                <label
                  className="eagle-dignitary-select-row"
                  key={row.id}
                >
                  <input
                    type="checkbox"
                    checked={selectedNationalIds.includes(row.id)}
                    onChange={event=>
                      setSelectedNationalIds(previous=>
                        event.target.checked?
                          [...previous,row.id]:
                          previous.filter(id=>id!==row.id)
                      )
                    }
                  />

                  <span>
                    <strong>
                      {eagleDignitaryTitle(row)||'Unnamed dignitary'}
                    </strong>

                    <span className="eagle-dignitary-preview-contact">
                      {renderFormContact(row)}
                    </span>
                  </span>
                </label>
              )
            }
          </section>
          <section className="card eagle-dignitary-export-row">
  <button
    type="button"
    className="primary"
    disabled={busy}
    onClick={()=>void exportDignitaries()}
  >
    {busy?'Preparing PDF…':'Export PDF'}
  </button>
</section>
        </>
      }
    </div>;
  }

  const renderGroup=(
    group:EagleDignitaryGroup,
    label:string
  )=>{
    const groupRows=rows
      .filter(row=>row.group_key===group)
      .sort(
        (a,b)=>
          a.display_order-b.display_order||
          a.id-b.id
      );

    return <section
      className="eagle-dignitary-group"
      key={group}
      data-dignitary-group={group}
      onDragOver={event=>{
        if(draggedId!==null){
          event.preventDefault();
          event.dataTransfer.dropEffect='move';
        }
      }}
      onDrop={event=>{
        event.preventDefault();

        const id=draggedId||
          Number(event.dataTransfer.getData('text/plain'));

        if(id){
          void reorderRows(id,null,group);
        }
      }}
    >
      <div className="eagle-dignitary-group-heading">
        <h2>{label}</h2>

        {canEdit&&
          <button
            type="button"
            className="button"
            disabled={busy||editorOpen}
            onClick={()=>openEditor(undefined,group)}
          >
            + Add
          </button>
        }
      </div>

      {groupRows.length===0?
        <p className="eagle-empty-group">No records.</p>:
        groupRows.map(renderManagementRow)
      }
    </section>;
  };

  return <div className="eagle-dignitary-management">
    {error&&<p className="error">{error}</p>}
    {notice&&
      <p className="eagle-resource-message">{notice}</p>
    }

    {editorOpen&&
      <form
        className="card eagle-dignitary-editor"
        onSubmit={saveDraft}
      >
        <div className="eagle-dignitary-editor-heading">
          <h2>{creating?'Add Dignitary':'Edit Dignitary'}</h2>

          <button
            type="button"
            className="button"
            onClick={closeEditor}
            disabled={busy}
          >
            Cancel
          </button>
        </div>

        <div className="eagle-dignitary-fields">
          <label>
            Organization
            <input
              maxLength={250}
              value={draft.organization}
              onChange={event=>
                updateField('organization',event.target.value)
              }
            />
          </label>

          <label>
            Title
            <input
              maxLength={250}
              value={draft.title}
              onChange={event=>
                updateField('title',event.target.value)
              }
            />
          </label>

          <label>
            Name
            <input
              maxLength={250}
              value={draft.name}
              onChange={event=>
                updateField('name',event.target.value)
              }
            />
          </label>

          <label>
            Group
            <select
              value={draft.group_key}
              onChange={event=>
                updateField(
                  'group_key',
                  event.target.value as EagleDignitaryGroup
                )
              }
            >
              <option value="core">Core Invites</option>
              <option value="local">Local Invites</option>
              <option value="national">National Correspondence</option>
            </select>
          </label>

          <label>
            Expiration Date
            <input
              type="date"
              value={draft.expiration_date||''}
              onChange={event=>
                updateField(
                  'expiration_date',
                  event.target.value||null
                )
              }
            />
            <span className="muted">
              Leave blank for no expiration.
            </span>
          </label>

          <label>
            Contact Type
            <select
              value={draft.contact_type||'website'}
              onChange={event=>
                updateField('contact_type',event.target.value)
              }
            >
              <option value="website">Website</option>
              <option value="email">Email</option>
              <option value="phone">Phone</option>
              <option value="address">Address</option>
            </select>
          </label>
        </div>

        {draft.contact_type!=='address'?
          <label className="eagle-dignitary-contact-field">
            {draft.contact_type==='website'?
              'Website URL':
            draft.contact_type==='email'?
              'Email Address':
              'Phone Number'}

            <input
              value={draft.contact_value}
              maxLength={2000}
              onChange={event=>
                updateField('contact_value',event.target.value)
              }
              placeholder={
                draft.contact_type==='website'?
                  'https://':
                draft.contact_type==='email'?
                  'name@example.com':
                  '(516) 555-1234'
              }
              type={
                draft.contact_type==='email'?
                  'email':
                draft.contact_type==='phone'?
                  'tel':
                  'url'
              }
            />
          </label>:
          <div className="eagle-dignitary-address-fields">
            <label>
              Street Address
              <input
                maxLength={250}
                value={draft.street_address_1}
                onChange={event=>
                  updateField('street_address_1',event.target.value)
                }
              />
            </label>

            <label>
              Address Line 2
              <input
                maxLength={250}
                value={draft.street_address_2}
                onChange={event=>
                  updateField('street_address_2',event.target.value)
                }
              />
            </label>

            <label>
              City
              <input
                maxLength={150}
                value={draft.city}
                onChange={event=>
                  updateField('city',event.target.value)
                }
              />
            </label>

            <label>
              State
              <input
                maxLength={100}
                value={draft.state}
                onChange={event=>
                  updateField('state',event.target.value)
                }
              />
            </label>

            <label>
              ZIP Code
              <input
                maxLength={30}
                value={draft.zip}
                onChange={event=>
                  updateField('zip',event.target.value)
                }
              />
            </label>
          </div>
        }

        {draft.group_key==='local'&&
          <fieldset className="eagle-dignitary-town-assignment">
            <legend>Applicable Towns</legend>

            <p className="muted">
              This invitation appears when a Scout's town matches
              one or more selected towns.
            </p>

            {options.towns.length===0?
              <p className="muted">
                No member towns are available yet.
              </p>:
              <div className="eagle-dignitary-town-checkboxes">
                {options.towns.map(town=>
                  <label key={town}>
                    <input
                      type="checkbox"
                      checked={draft.towns.some(
                        value=>
                          eagleTownKey(value)===eagleTownKey(town)
                      )}
                      onChange={event=>
                        updateField(
                          'towns',
                          event.target.checked?
                            [...draft.towns,town]:
                            draft.towns.filter(
                              value=>
                                eagleTownKey(value)!==eagleTownKey(town)
                            )
                        )
                      }
                    />
                    <span>{town}</span>
                  </label>
                )}
              </div>
            }
          </fieldset>
        }

        <div className="eagle-dignitary-editor-actions">
          <button
            type="submit"
            className="primary"
            disabled={busy}
          >
            {busy?'Saving…':'Save Changes'}
          </button>

          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={closeEditor}
          >
            Cancel
          </button>
        </div>
      </form>
    }

    {renderGroup('core','Core Invites')}
    {renderGroup('local','Local Invites')}
    {renderGroup('national','National Correspondence')}

    {busy&&
      <p className="muted eagle-dignitary-saving">Saving…</p>
    }
  </div>;
}

type EagleScriptBlock={
  id:string;
  type:'speaker'|'note'|'section'|'pageBreak';
  title:string;
  speaker:string;
  color:string;
  optional:boolean;
  html:string;
};

const EAGLE_SCRIPT_SPEAKER_COLORS=[
  {name:'Red',dark:'#EA9999',light:'#FFEAEA'},
  {name:'Yellow',dark:'#FFE599',light:'#FDFFEA'},
  {name:'Green',dark:'#B6D7A8',light:'#E8FFE6'},
  {name:'Blue',dark:'#A4C2F4',light:'#E1F0FF'},
  {name:'Purple',dark:'#B4A7D6',light:'#FAE5FF'},
  {name:'Pink',dark:'#EAD1DC',light:'#FFE3F1'},
  {name:'Gray',dark:'#D0E0E3',light:'#FFFFFF'}
] as const;

function eagleScriptSpeakerPalette(color:string){
  const legacyColors:Record<string,string>={
    '#003F87':'#A4C2F4',
    '#CE1126':'#EA9999',
    '#1A1A1A':'#D0E0E3',
    '#515354':'#D0E0E3'
  };

  const normalized=(
    legacyColors[color.toUpperCase()]||
    color
  ).toUpperCase();

  return EAGLE_SCRIPT_SPEAKER_COLORS.find(
    item=>item.dark===normalized
  )||EAGLE_SCRIPT_SPEAKER_COLORS[3];
}

type EagleScriptDocument={
  version:1;
  title:string;
  blocks:EagleScriptBlock[];
};

type EagleScriptExportVariables=Record<string,string>;

type EagleScriptVariableField={
  key:string;
  label:string;
};

function eagleScriptVariableKey(label:string){
  return label.trim().toLowerCase();
}

function eagleScriptDecodeVariable(value:string|null){
  try{
    const label=decodeURIComponent(String(value||'')).trim();

    return label.length<=100?label:'';
  }catch{
    return '';
  }
}

function eagleScriptVariableFields(
  blocks:EagleScriptBlock[]
):EagleScriptVariableField[]{
  const fields:EagleScriptVariableField[]=[];
  const seen=new Set<string>();

  for(const block of blocks){
    const parsed=new DOMParser().parseFromString(
      eagleScriptSanitizeHtml(block.html),
      'text/html'
    );

    parsed.querySelectorAll(
      'span[data-eagle-variable]'
    ).forEach(element=>{
      const label=eagleScriptDecodeVariable(
        element.getAttribute('data-eagle-variable')
      );

      if(!label)
        return;

      const key=eagleScriptVariableKey(label);

      if(seen.has(key))
        return;

      seen.add(key);
      fields.push({key,label});
    });
  }

  return fields;
}

function eagleScriptSanitizeHtml(value:string):string{
  const parsed=new DOMParser().parseFromString(
    String(value||'').slice(0,50000),
    'text/html'
  );

  const output=document.createElement('div');

  const allowed=new Set([
    'b','strong','i','em','u',
    'p','div','br','ul','ol','li',
    'blockquote','sub','sup','span'
  ]);

  const blocked=new Set([
    'script','style','iframe','object',
    'svg','math','img','video','audio',
    'source','link','meta','form',
    'input','button'
  ]);

  const copy=(source:Node,target:Node)=>{
    for(const child of Array.from(source.childNodes)){
      if(child.nodeType===Node.TEXT_NODE){
        target.appendChild(
          document.createTextNode(
            child.textContent||''
          )
        );
        continue;
      }

      if(child.nodeType!==Node.ELEMENT_NODE)
        continue;

      const element=child as Element;
      const name=element.tagName.toLowerCase();

      if(blocked.has(name))
        continue;

      if(allowed.has(name)){
        const safe=document.createElement(name);

        if(name==='span'){
          const label=eagleScriptDecodeVariable(
            element.getAttribute('data-eagle-variable')
          );

          if(label){
            safe.setAttribute(
              'data-eagle-variable',
              encodeURIComponent(label)
            );

            safe.setAttribute('contenteditable','false');
            safe.textContent=label;
            target.appendChild(safe);
            continue;
          }
        }

        target.appendChild(safe);
        copy(element,safe);
      }else{
        copy(element,target);
      }
    }
  };

  copy(parsed.body,output);

  return output.innerHTML;
}

function eagleScriptTodayISO(){
  const now=new Date();

  return [
    now.getFullYear(),
    String(now.getMonth()+1).padStart(2,'0'),
    String(now.getDate()).padStart(2,'0')
  ].join('-');
}

function eagleScriptResolveVariables(
  text:string,
  variables:EagleScriptExportVariables
){
  return String(text||'');
}

function eagleScriptResolveHtml(
  html:string,
  variables:EagleScriptExportVariables
){
  const safeHtml=eagleScriptSanitizeHtml(html);

  const parsed=new DOMParser().parseFromString(
    safeHtml,
    'text/html'
  );

  parsed.querySelectorAll(
    'span[data-eagle-variable]'
  ).forEach(element=>{
    const label=eagleScriptDecodeVariable(
      element.getAttribute('data-eagle-variable')
    );

    if(!label)
      return;

    const key=eagleScriptVariableKey(label);
    const value=variables[key]??'';

    element.replaceWith(
      document.createTextNode(value)
    );
  });

const walker=document.createTreeWalker(
  parsed.body,
  NodeFilter.SHOW_TEXT
);

const textNodes:Text[]=[];

while(walker.nextNode()){
  textNodes.push(walker.currentNode as Text);
}

textNodes.forEach(node=>{
  node.textContent=
    (node.textContent||'').replace(/\u200B/g,'');
});
  
  return parsed.body.innerHTML;
}

function eagleScriptBuildDocx(
  script:EagleScriptDocument,
  variables:EagleScriptExportVariables
){
  const children:any[]=[];

  const title=eagleScriptResolveVariables(
    script.title,
    variables
  );

  children.push(
    new Paragraph({
      alignment:AlignmentType.CENTER,
      spacing:{after:240},
      children:[
        new TextRun({
          text:title,
          font:'Times New Roman',
          size:28,
          bold:true
        })
      ]
    })
  );

  for(const block of script.blocks){

    if(block.type==='pageBreak'){
      children.push(
        new Paragraph({
          children:[new PageBreak()]
        })
      );

      continue;
    }

    if(block.type==='speaker'){
      const speaker=eagleScriptResolveVariables(
        block.speaker,
        variables
      ).trim();

      const speakerPalette=
        eagleScriptSpeakerPalette(block.color);

      const color=speakerPalette.dark.slice(1);

      if(speaker){
        children.push(
          new Paragraph({
            keepNext:true,
            spacing:{
              before:160,
              after:80
            },
            children:[
              new TextRun({
                text:speaker,
                font:'Times New Roman',
                size:28,
                bold:true,
                color:'000000',
                shading:{
                  type:ShadingType.CLEAR,
                  fill:color
                }
              })
            ]
          })
        );
      }
    }

    if(
      (
        block.type==='section'||
        block.type==='note'
      )&&
      block.title.trim()
    ){
      children.push(
        new Paragraph({
          keepNext:true,
          spacing:{
            before:120,
            after:80
          },
          children:[
            new TextRun({
              text:eagleScriptResolveVariables(
                block.title,
                variables
              ),
              font:'Times New Roman',
              size:28,
              bold:block.type==='section',
              italics:block.type==='note'
            })
          ]
        })
      );
    }

    if(block.type==='section'){
      continue;
    }
    
    const resolvedHtml=eagleScriptResolveHtml(
      block.html,
      variables
    );

    const styles=[
      "font-family:'Times New Roman'",
      'font-size:14pt'
    ];

    if(block.type==='speaker'){
      const speakerPalette=
        eagleScriptSpeakerPalette(block.color);

      styles.push(
        `background-color:${speakerPalette.light}`
      );
    }

    if(block.type==='note')
      styles.push('font-style:italic');

    const html=
      `<div style="${styles.join(';')}">`+
      `${resolvedHtml||'<p></p>'}`+
      `</div>`;

    children.push(
      ...htmlToContent(html)
    );
  }

  return new WordDocument({
    creator:'Troop 690',
    title,

    styles:{
      default:{
        document:{
          run:{
            font:'Times New Roman',
            size:28
          },
          paragraph:{
            spacing:{after:120}
          }
        }
      }
    },

    sections:[
      {
        properties:{
          page:{
            size:{
              width:12240,
              height:15840
            },
            margin:{
              top:1440,
              right:1440,
              bottom:1440,
              left:1440
            }
          }
        },
        children
      }
    ]
  });
}

function EagleScriptPanel({
  mode,
  canEdit,
  onDirtyChange
}:{
  mode:'view'|'edit';
  canEdit:boolean;
  onDirtyChange:(dirty:boolean)=>void;
}){
  const editing=mode==='edit'&&canEdit;

  const [script,setScript]=useState<EagleScriptDocument>({
    version:1,
    title:'Eagle Scout Court of Honor Script',
    blocks:[]
  });

  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [dirty,setDirty]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [activeBlockId,setActiveBlockId]=useState('');
  const [showVariables,setShowVariables]=useState(false);
  const [
    selectedOptionalSectionIds,
    setSelectedOptionalSectionIds
  ]=useState<string[]>([]);
  
const [exportVariables,setExportVariables]=
  useState<EagleScriptExportVariables>({});

const [newVariableName,setNewVariableName]=
  useState('');

const variableSelection=useRef<Range|null>(null);

useEffect(()=>{
  const trackSelection=()=>{
    const editor=editors.current[activeBlockId];

    if(!editor)
      return;

    const selection=window.getSelection();

    if(
      selection&&
      selection.rangeCount>0&&
      selection.anchorNode&&
      selection.focusNode&&
      editor.contains(selection.anchorNode)&&
      editor.contains(selection.focusNode)
    ){
      variableSelection.current=
        selection.getRangeAt(0).cloneRange();
    }
  };

  document.addEventListener(
    'selectionchange',
    trackSelection
  );

  return ()=>{
    document.removeEventListener(
      'selectionchange',
      trackSelection
    );
  };
},[activeBlockId]);
  
  const editors=useRef<
    Record<string,HTMLDivElement|null>
  >({});

  const editorHtml=(editor:HTMLDivElement|null)=>{
  if(!editor)
    return '';

  const clone=editor.cloneNode(true) as HTMLDivElement;

  clone.querySelectorAll(
    'span[data-eagle-variable]'
  ).forEach(element=>{
    const label=eagleScriptDecodeVariable(
      element.getAttribute('data-eagle-variable')
    );

    if(label)
      element.textContent=label;

    element.removeAttribute('data-remove');
  });

  return clone.innerHTML;
};

const rememberVariableSelection=(editor:HTMLDivElement)=>{
  const selection=window.getSelection();

  if(
    selection&&
    selection.rangeCount>0&&
    editor.contains(selection.getRangeAt(0).commonAncestorContainer)
  ){
    variableSelection.current=
      selection.getRangeAt(0).cloneRange();
  }
};

  const importInput=useRef<HTMLInputElement|null>(null);

  const markDirty=()=>{
    setDirty(true);
    onDirtyChange(true);
    setMessage('');
  };

  useEffect(()=>{
    let mounted=true;

    api('/eagle-resources/script')
      .then((result:any)=>{
        if(!mounted)
          return;

        const data=result?.script;

        if(
          data&&
          Array.isArray(data.blocks)
        ){
          setScript({
            version:1,
            title:String(
              data.title||
              'Eagle Scout Court of Honor Script'
            ),
            blocks:data.blocks
          });
        }

        setDirty(false);
        onDirtyChange(false);
      })
      .catch((e:any)=>{
        if(mounted){
          setError(
            e?.message||
            'Unable to load the script.'
          );
        }
      })
      .finally(()=>{
        if(mounted)
          setLoading(false);
      });

    return ()=>{
      mounted=false;
    };
  },[onDirtyChange]);

  const getCurrentScript=():EagleScriptDocument=>({
    ...script,
    blocks:script.blocks.map(block=>({
      ...block,
      html:
        editorHtml(editors.current[block.id])||
        block.html
    }))
  });

  const syncBlock=(
    id:string,
    html?:string
  )=>{
    const value=
      html??
      editorHtml(editors.current[id])??
      '';

    setScript(current=>({
      ...current,
      blocks:current.blocks.map(block=>
        block.id===id?
          {...block,html:value}:
          block
      )
    }));
  };

  const updateBlock=(
    id:string,
    updates:Partial<EagleScriptBlock>
  )=>{
    setScript(current=>({
      ...current,
      blocks:current.blocks.map(block=>
        block.id===id?
          {...block,...updates}:
          block
      )
    }));

    markDirty();
  };

  const addBlock=(
    type:EagleScriptBlock['type']
  )=>{
    const id=crypto.randomUUID();

    const block:EagleScriptBlock={
      id,
      type,
      title:
        type==='section'?
          'New Section':
        type==='note'?
          'Stage Direction':
          '',
      speaker:
        type==='speaker'?
          'Speaker Name':
          '',
      color:'#D0E0E3',
      optional:false,
      html:'<p></p>'
    };

    setScript(current=>({
      ...current,
      blocks:[...current.blocks,block]
    }));

    setActiveBlockId(id);
    markDirty();
  };

  const removeBlock=(id:string)=>{
    if(!window.confirm(
      'Delete this script section?'
    )){
      return;
    }

    setScript(current=>({
      ...current,
      blocks:current.blocks.filter(
        block=>block.id!==id
      )
    }));

    delete editors.current[id];
    markDirty();
  };

  const moveBlock=(
    id:string,
    direction:-1|1
  )=>{
    setScript(current=>{
      const blocks=[...current.blocks];
      const from=blocks.findIndex(
        block=>block.id===id
      );

      const to=from+direction;

      if(
        from<0||
        to<0||
        to>=blocks.length
      ){
        return current;
      }

      [blocks[from],blocks[to]]=[
        blocks[to],
        blocks[from]
      ];

      return {...current,blocks};
    });

    markDirty();
  };

  const runFormat=(command:string)=>{
    const editor=editors.current[activeBlockId];

    if(!editor)
      return;

    editor.focus();
    document.execCommand(command,false);

    syncBlock(activeBlockId,editor.innerHTML);
    markDirty();
  };

const insertVariable=(rawLabel:string)=>{
  const editor=editors.current[activeBlockId];
  const label=rawLabel.trim();

  if(!editor||!label)
    return;

  if(label.length>100){
    setError('Variable names cannot exceed 100 characters.');
    return;
  }

  const chip=document.createElement('span');

  chip.setAttribute(
    'data-eagle-variable',
    encodeURIComponent(label)
  );

  chip.setAttribute('contenteditable','false');
  chip.textContent=label;

  const beforeText=document.createTextNode('\u200B');
  const afterText=document.createTextNode('\u200B');

  let range=variableSelection.current;

  if(
    !range||
    !editor.contains(range.commonAncestorContainer)
  ){
    range=document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
  }

  editor.focus();

  const selection=window.getSelection();

  selection?.removeAllRanges();
  selection?.addRange(range);

  range.deleteContents();

  const fragment=document.createDocumentFragment();

  fragment.appendChild(beforeText);
  fragment.appendChild(chip);
  fragment.appendChild(afterText);

  range.insertNode(fragment);

  range.setStart(afterText,1);
  range.collapse(true);

  selection?.removeAllRanges();
  selection?.addRange(range);

  variableSelection.current=range.cloneRange();

  syncBlock(activeBlockId);
  markDirty();
  setNewVariableName('');
};

  const saveScript=async()=>{
    if(!editing)
      return;

    setSaving(true);
    setError('');
    setMessage('');

    try{
      const current=getCurrentScript();

      const result:any=await put(
        '/admin/eagle-resources/script',
        {script:current}
      );

      const saved=result?.script||current;

      setScript(saved);
      setDirty(false);
      onDirtyChange(false);
      setMessage('Script saved.');
    }catch(e:any){
      setError(
        e?.message||
        'Unable to save the script.'
      );
    }finally{
      setSaving(false);
    }
  };

  const downloadEagleScript=()=>{
    const current=getCurrentScript();

    const blob=new Blob(
      [JSON.stringify(current,null,2)],
      {type:'application/json'}
    );

    const url=URL.createObjectURL(blob);
    const anchor=document.createElement('a');

    const filename=
      current.title
        .replace(/[^a-z0-9]+/gi,'-')
        .replace(/^-|-$/g,'')
        .toLowerCase()||
      'eagle-scout-script';

    anchor.href=url;
    anchor.download=`${filename}.eaglescript`;
    anchor.click();

    URL.revokeObjectURL(url);
  };

  const downloadDocx=async()=>{
    setError('');
    setMessage('');

    const current=getCurrentScript();

    const includedScript:EagleScriptDocument={
      ...current,
      blocks:current.blocks.filter(block=>
        !block.optional||
        selectedOptionalSectionIds.includes(block.id)
      )
    };

    const requiredFields=eagleScriptVariableFields(
      includedScript.blocks
    );
    
    for(const field of requiredFields){
      if(!exportVariables[field.key]?.trim()){
        setError(
          `Enter ${field.label} for this export.`
        );
        return;
      }
    }

    try{
      const documentFile=eagleScriptBuildDocx(
        includedScript,
        exportVariables
      );

      const blob=await Packer.toBlob(documentFile);
      const url=URL.createObjectURL(blob);

      const filename=
        includedScript.title
          .replace(/[^a-z0-9]+/gi,'-')
          .replace(/^-|-$/g,'')
          .toLowerCase()||
        'eagle-scout-script';

      const anchor=document.createElement('a');

      anchor.href=url;
      anchor.download=`${filename}.docx`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(
        ()=>URL.revokeObjectURL(url),
        1000
      );

      setMessage('DOCX exported.');
    }catch(e:any){
      setError(
        e?.message||
        'Unable to export the DOCX document.'
      );
    }
  };

  const importEagleScript=async(
    event:React.ChangeEvent<HTMLInputElement>
  )=>{
    const file=event.target.files?.[0];

    if(!file)
      return;

    setError('');
    setMessage('');

    try{
      if(
        dirty&&
        !window.confirm(
          'Importing will replace the current unsaved script. Continue?'
        )
      ){
        return;
      }

      if(file.size>400000){
        throw new Error(
          'The file is too large to import.'
        );
      }

      const parsed=JSON.parse(await file.text());

      if(!Array.isArray(parsed?.blocks)){
        throw new Error(
          'This is not a valid .eaglescript file.'
        );
      }

      const allowedTypes=[
        'speaker',
        'note',
        'section',
        'pageBreak'
      ];

      const imported:EagleScriptDocument={
        version:1,
        title:String(
          parsed.title||
          'Eagle Scout Court of Honor Script'
        ),
        blocks:parsed.blocks.map((block:any)=>{
          const oldType=String(block?.type||'');
          const legacyOptional=oldType==='optional';

          const type=
            legacyOptional?
              'section':
            oldType==='paragraph'?
              'speaker':
            allowedTypes.includes(oldType)?
              oldType:
              'speaker';

          return {
            id:crypto.randomUUID(),
            type,
            title:String(block?.title||''),
            speaker:String(block?.speaker||''),
            color:
              /^#[0-9a-f]{6}$/i.test(
                String(block?.color||'')
              )?
                String(block.color):
                '#003F87',
            optional:
              legacyOptional?
                true:
                block?.optional===true,
            html:eagleScriptSanitizeHtml(
              String(block?.html||'')
            )
          } as EagleScriptBlock;
        })
      };

      editors.current={};
      setScript(imported);
      markDirty();
      setMessage(
        'Script imported. Save to keep these changes.'
      );
    }catch(e:any){
      setError(
        e?.message||
        'Unable to import this script.'
      );
    }finally{
      event.target.value='';
    }
  };

  const includedBlocks=script.blocks.filter(block=>
    !block.optional||
    selectedOptionalSectionIds.includes(block.id)
  );

const variableFields=eagleScriptVariableFields(
  includedBlocks
);
  
  if(loading)
    return <div className="muted">Loading script…</div>;

  return <div className="eagle-script">
    {error&&
      <div className="member-notice">
        {error}
      </div>
    }

    {message&&
      <p className="muted">{message}</p>
    }

    {!editing&&
      <div className="eagle-script-export-options">
        <h2>Export Court of Honor Script</h2>

        <p className="muted">
          Select the optional sections to include, then
          provide the information needed for this script.
        </p>

        <div className="eagle-script-optional-sections">
          <strong>Optional Sections</strong>

          {script.blocks.some(block=>
            block.type==='section'&&block.optional
          )?
            script.blocks
              .filter(block=>
                block.type==='section'&&block.optional
              )
              .map(block=>
                <label
                  key={block.id}
                  className="eagle-script-checkbox"
                >
                  <input
                    type="checkbox"
                    checked={selectedOptionalSectionIds.includes(
                      block.id
                    )}
                    onChange={e=>
                      setSelectedOptionalSectionIds(current=>
                        e.target.checked?
                          [...current,block.id]:
                          current.filter(id=>id!==block.id)
                      )
                    }
                  />
                  Include this section: {block.title||'Untitled Section'}
                </label>
              ):
              <p className="muted">
                There are no optional sections.
              </p>
          }
        </div>

        {variableFields.map(field=>
          <label key={field.key}>
            {field.label}
            <input
              type="text"
              value={exportVariables[field.key]||''}
              onChange={e=>
                setExportVariables(current=>({
                  ...current,
                  [field.key]:e.target.value
                }))
              }
            />
          </label>
        )}

        <button
          type="button"
          className="primary"
          onClick={downloadDocx}
        >
          Download DOCX
        </button>
      </div>
    }

    {editing&&
      <>
        <div className="eagle-script-actions">
          <button
            type="button"
            className="primary"
            onClick={saveScript}
            disabled={saving}
          >
            {saving?'Saving…':'Save Script'}
          </button>

          <button
            type="button"
            onClick={downloadEagleScript}
          >
            Export .eaglescript
          </button>

          <button
            type="button"
            onClick={()=>importInput.current?.click()}
          >
            Import .eaglescript
          </button>

          <input
            ref={importInput}
            type="file"
            accept=".eaglescript,.json,application/json"
            hidden
            onChange={importEagleScript}
          />
        </div>

        <label className="eagle-script-title">
          Script Title
          <input
            value={script.title}
            maxLength={200}
            onChange={e=>{
              setScript(current=>({
                ...current,
                title:e.target.value
              }));
              markDirty();
            }}
          />
        </label>

        <div className="eagle-script-toolbar">
          {[
            ['bold','B'],
            ['italic','I'],
            ['underline','U'],
            ['insertUnorderedList','• Bullets'],
            ['insertOrderedList','1. Numbered List']
          ].map(([command,label])=>
            <button
              key={command}
              type="button"
              onMouseDown={e=>e.preventDefault()}
              onClick={()=>runFormat(command)}
            >
              {label}
            </button>
          )}

          <button
            type="button"
            onMouseDown={e=>e.preventDefault()}
            onClick={()=>setShowVariables(v=>!v)}
          >
            Insert Variable
          </button>
        </div>

{showVariables&&
  <div className="eagle-script-variables">
    <input
      type="text"
      value={newVariableName}
      maxLength={100}
      placeholder="Variable Name"
      aria-label="Variable Name"
      onChange={e=>setNewVariableName(e.target.value)}
    />

    <button
      type="button"
      onMouseDown={e=>e.preventDefault()}
      disabled={!newVariableName.trim()}
      onClick={()=>insertVariable(newVariableName)}
    >
      Add Variable
    </button>
  </div>
}

        <div className="eagle-script-add-block">
          <span>Add section:</span>

          <button
            type="button"
            onClick={()=>addBlock('speaker')}
          >
            Speaker
          </button>

          <button
            type="button"
            onClick={()=>addBlock('section')}
          >
            Section
          </button>

          <button
            type="button"
            onClick={()=>addBlock('note')}
          >
            Note
          </button>

          <button
            type="button"
            onClick={()=>addBlock('pageBreak')}
          >
            Page Break
          </button>
        </div>
      </>
    }

  {editing&&
    <div className="eagle-script-blocks">
      {script.blocks.map((block,index)=>{

        if(block.type==='pageBreak'){
          return <div
            key={block.id}
            className="eagle-script-page-break"
          >
            <span>Page Break</span>

            {editing&&
              <button
                type="button"
                onClick={()=>removeBlock(block.id)}
              >
                Delete
              </button>
            }
          </div>;
        }

        return <section
          key={block.id}
          className={
            'eagle-script-block '+
            (block.type==='note'?
              'eagle-script-note':
              '')
          }
        >
          {editing&&
            <div className="eagle-script-block-actions">
              <button
                type="button"
                aria-label="Move section up"
                disabled={index===0}
                onClick={()=>moveBlock(block.id,-1)}
              >
                ∧
              </button>

              <button
                type="button"
                aria-label="Move section down"
                disabled={index===script.blocks.length-1}
                onClick={()=>moveBlock(block.id,1)}
              >
                ∨
              </button>

              <button
                type="button"
                onClick={()=>removeBlock(block.id)}
              >
                −
              </button>
            </div>
          }

          {block.type==='speaker'&&
            (() => {
              const speakerPalette=
                eagleScriptSpeakerPalette(block.color);

              return (
                <div className="eagle-script-speaker">
                  {editing?
                    <div className="eagle-script-speaker-editor">
                      <label>
                        Speaker
                        <input
                          value={block.speaker}
                          style={{
                            backgroundColor:speakerPalette.dark
                          }}
                          onChange={e=>
                            updateBlock(block.id,{
                              speaker:e.target.value
                            })
                          }
                        />
                      </label>

                      <div
                        className="eagle-script-color-swatches"
                        role="group"
                        aria-label="Speaker color"
                      >
                        {EAGLE_SCRIPT_SPEAKER_COLORS.map(color=>
                          <button
                            key={color.name}
                            type="button"
                            className="eagle-script-color-swatch"
                            title={color.name}
                            aria-label={color.name}
                            aria-pressed={
                              speakerPalette.name===color.name
                            }
                            style={{
                              backgroundColor:color.dark
                            }}
                            onClick={()=>
                              updateBlock(block.id,{
                                color:color.dark
                              })
                            }
                          >
                            {speakerPalette.name===color.name&&
                              <span aria-hidden="true">✓</span>
                            }
                          </button>
                        )}
                      </div>
                    </div>:
                    <strong
                      style={{
                        backgroundColor:speakerPalette.dark
                      }}
                    >
                      {block.speaker}
                    </strong>
                  }
                </div>
              );
            })()
          }

          {block.type==='section'&&
            <div className="eagle-script-block-heading">
              {editing?
                <>
                  <label>
                    Section Title
                    <input
                      value={block.title}
                      onChange={e=>
                        updateBlock(block.id,{
                          title:e.target.value
                        })
                      }
                    />
                  </label>

                  <label className="eagle-script-checkbox">
                    <input
                      type="checkbox"
                      checked={block.optional}
                      onChange={e=>
                        updateBlock(block.id,{
                          optional:e.target.checked
                        })
                      }
                    />
                    Optional
                  </label>
                </>:
                <strong>{block.title}</strong>
              }
            </div>
          }

          {block.type==='note'&&editing&&
            <label>
              Note Title
              <input
                value={block.title}
                onChange={e=>
                  updateBlock(block.id,{
                    title:e.target.value
                  })
                }
              />
            </label>
          }

          {block.type==='note'&&!editing&&
            block.title&&
            <strong>{block.title}</strong>
          }

          {(block.type==='speaker'||block.type==='note')&&
          (editing?
            <div
              ref={element=>{
                editors.current[block.id]=element;

                if(
                  element&&
                  element.dataset.initialized!=='true'
                ){
                  element.innerHTML=block.html||'<p></p>';
                  element.dataset.initialized='true';
                }
              }}
              className="eagle-script-editable"
              style={
                block.type==='speaker'?
                  {
                    backgroundColor:
                      eagleScriptSpeakerPalette(block.color).light
                  }:
                  undefined
              }
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-label={
                block.type==='note'?
                  'Script note':
                  'Script text'
              }
onFocus={e=>{
  setActiveBlockId(block.id);
  rememberVariableSelection(e.currentTarget);
}}
onMouseUp={e=>
  rememberVariableSelection(e.currentTarget)
}
onKeyUp={e=>
  rememberVariableSelection(e.currentTarget)
}
onInput={()=>{
  syncBlock(block.id);
  markDirty();
}}
onClick={e=>{
  const chip=(e.target as HTMLElement).closest(
    'span[data-eagle-variable]'
  ) as HTMLElement|null;

  if(!chip||!e.currentTarget.contains(chip))
    return;

  if(chip.dataset.remove==='true'){
    chip.remove();
  }else{
    chip.dataset.remove='true';
    chip.textContent='Remove';
  }

  syncBlock(block.id);
  markDirty();
}}
              onPaste={e=>{
                e.preventDefault();
              
                const html=e.clipboardData.getData('text/html');
                const text=e.clipboardData.getData('text/plain');
              
                if(html){
                  document.execCommand(
                    'insertHTML',
                    false,
                    eagleScriptSanitizeHtml(html)
                  );
                }else{
                  document.execCommand(
                    'insertText',
                    false,
                    text
                  );
                }
              
                syncBlock(
                  block.id,
                  e.currentTarget.innerHTML
                );
              
                markDirty();
              }}
            />:
            <div
              className="eagle-script-rendered"
              dangerouslySetInnerHTML={{
                __html:block.html
              }}
            />
          )}
        </section>;
      })}
    </div>
    }

    {dirty&&editing&&
      <p className="muted">
        Unsaved script changes.
      </p>
    }
  </div>;
}

function EagleResources({me}:{me:any}){
  const navigate=useNavigate();

  const [documents,setDocuments]=
    useState<any[]>([]);

  const [drafts,setDrafts]=
    useState<Record<string,EagleResourceDraft>>({});

  const [activeTab,setActiveTab]=
    useState<'instructions'|'dignitaries'|'script'>(
      'instructions'
    );

  const [mode,setMode]=
    useState<'form'|'update'>('form');

  const [loading,setLoading]=useState(true);
  const [savingKey,setSavingKey]=
    useState<string|null>(null);

  const [error,setError]=useState('');
  const [message,setMessage]=useState('');

  const [dignitaryDirty,setDignitaryDirty]=useState(false);
  const [scriptDirty,setScriptDirty]=useState(false);

  const canEdit=
    !!me?.isAdministrator&&
    !!me?.permissions?.includes('EGRV')||
    (
      !!me?.permissions?.includes('EGRE')&&
      !!me?.permissions?.includes('EGRV')
    );

  const load=async()=>{
    try{
      const result=
        await api('/eagle-resources/instructions');

      const rows=eagleInstructionResources.map(
        item=>
          (result.documents||[]).find(
            (doc:any)=>
              doc.resource_key===item.key
          )||{
            resource_key:item.key,
            source_type:'none',
            external_url:null,
            original_filename:null
          }
      );

      const nextDrafts:Record<
        string,
        EagleResourceDraft
      >={};

      for(const doc of rows){
        nextDrafts[doc.resource_key]={
          sourceType:
            doc.source_type||'none',
          url:doc.external_url||'',
          file:null
        };
      }

      setDocuments(rows);
      setDrafts(nextDrafts);
      setError('');
    }catch(e:any){
      setError(
        e?.message||
        'Unable to load Eagle Resources.'
      );
    }finally{
      setLoading(false);
    }
  };

  useEffect(()=>{
    load();
  },[]);

  const getDocument=(key:string)=>
    documents.find(
      doc=>doc.resource_key===key
    );

  const getDraft=(key:string):EagleResourceDraft=>
    drafts[key]||{
      sourceType:'none',
      url:'',
      file:null
    };

  const hasChanges=(key:string)=>{
    const doc=getDocument(key);
    const draft=getDraft(key);

    return (
      draft.sourceType!==
        (doc?.source_type||'none')||
      draft.url!==
        (doc?.external_url||'')||
      draft.file!==null
    );
  };

  const hasUnsavedChanges=
    eagleInstructionResources.some(
      item=>hasChanges(item.key)
    )||dignitaryDirty||scriptDirty;

  const resetDrafts=()=>{
    const next:Record<
      string,
      EagleResourceDraft
    >={};

    for(const item of eagleInstructionResources){
      const doc=getDocument(item.key);

      next[item.key]={
        sourceType:doc?.source_type||'none',
        url:doc?.external_url||'',
        file:null
      };
    }

    setDrafts(next);
  };

  useEffect(()=>{
    if(!hasUnsavedChanges)
      return;

    const warn=(event:BeforeUnloadEvent)=>{
      event.preventDefault();
      event.returnValue='';
    };

    window.addEventListener(
      'beforeunload',
      warn
    );

    return ()=>{
      window.removeEventListener(
        'beforeunload',
        warn
      );
    };
  },[hasUnsavedChanges]);

  const confirmDiscard=()=>{
    if(!hasUnsavedChanges)
      return true;

    return window.confirm(
      'You have unsaved changes. Discard them?'
    );
  };

  const changeTab=(
    next:'instructions'|'dignitaries'|'script'
  )=>{
    if(next===activeTab)
      return;

    if(!confirmDiscard())
      return;

    if(hasUnsavedChanges){
      resetDrafts();
      setDignitaryDirty(false);
      setScriptDirty(false);
    }

    setError('');
    setMessage('');
    setActiveTab(next);
  };

  const changeMode=(
    next:'form'|'update'
  )=>{
    if(next===mode)
      return;

    if(!confirmDiscard())
      return;

    if(hasUnsavedChanges){
      resetDrafts();
      setDignitaryDirty(false);
      setScriptDirty(false);
    }

    setError('');
    setMessage('');
    setMode(next);
  };

  const updateDraft=(
    key:string,
    changes:Partial<EagleResourceDraft>
  )=>{
    setDrafts(previous=>({
      ...previous,
      [key]:{
        ...getDraft(key),
        ...changes
      }
    }));

    setError('');
    setMessage('');
  };

  const saveResource=async(
    item:typeof eagleInstructionResources[number]
  )=>{
    const draft=getDraft(item.key);

    setError('');
    setMessage('');

    if(
      draft.sourceType==='upload'&&
      !draft.file
    ){
      setError(
        `Choose a file for ${item.label}.`
      );
      return;
    }

    setSavingKey(item.key);

    try{
      if(draft.sourceType==='upload'){
        const form=new FormData();

        form.append('file',draft.file!);

        const response=await fetch(
          `/api/admin/eagle-resources/instructions/${item.key}`,
          {
            method:'PUT',
            body:form,
            credentials:'include'
          }
        );

        const data=
          await response.json().catch(()=>({}));

        if(!response.ok){
          throw new Error(
            data?.error||
            `Unable to save ${item.label}.`
          );
        }
      }else{
        await put(
          `/admin/eagle-resources/instructions/${item.key}`,
          {
            sourceType:draft.sourceType,
            ...(draft.sourceType==='url'?
              {url:draft.url}:
              {})
          }
        );
      }

      await load();

      setMessage(
        `${item.label} saved.`
      );
    }catch(e:any){
      setError(
        e?.message||
        `Unable to save ${item.label}.`
      );
    }finally{
      setSavingKey(null);
    }
  };

  const openResource=(doc:any)=>{
    let url='';

    if(doc.source_type==='url'){
      url=String(doc.external_url||'');
    }else if(doc.source_type==='upload'){
      url=
        `/api/eagle-resources/instructions/`+
        `${doc.resource_key}/download`;
    }

    if(url)
      window.open(
        url,
        '_blank',
        'noopener,noreferrer'
      );
  };

  return <section className="page eagle-resources-page">
    <div className="page-head eagle-resources-page-head">
      <h1>Resources</h1>

      <div className="eagle-resources-head-actions">
        {canEdit&&
          <div className="eagle-resources-mode-toggle">
            <button
              type="button"
              className={mode==='form'?'active':''}
              onClick={()=>changeMode('form')}
            >
              Form View
            </button>
            <button
              type="button"
              className={mode==='update'?'active':''}
              onClick={()=>changeMode('update')}
            >
              Update
            </button>
          </div>
        }

        <button
          type="button"
          className="button page-close-button eagle-resources-close-button"
          aria-label="Return to Eagle Scouts"
          title="Return to Eagle Scouts"
          onClick={()=>{
            if(!confirmDiscard())
              return;

            navigate('/eagles');
          }}
        >
          <span className="page-close-glyph">×</span>
        </button>
      </div>
    </div>

    <div className="eagle-resource-tabs" role="tablist">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab==='instructions'}
        className={activeTab==='instructions'?'active':''}
        onClick={()=>changeTab('instructions')}
      >
        Instructions
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab==='dignitaries'}
        className={activeTab==='dignitaries'?'active':''}
        onClick={()=>changeTab('dignitaries')}
      >
        Dignitaries
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab==='script'}
        className={activeTab==='script'?'active':''}
        onClick={()=>changeTab('script')}
      >
        Script
      </button>
    </div>

    {error&&
      <p className="error">{error}</p>
    }

    {message&&
      <p className="eagle-resource-message">
        {message}
      </p>
    }

    {activeTab==='instructions'&&
      <>
        {loading&&documents.length===0?
          <Loading/>:
          <div className="eagle-resource-grid">
            {eagleInstructionResources.map(item=>{
              const doc=getDocument(item.key);
              const draft=getDraft(item.key);

              return <section
                className="card eagle-resource-card"
                key={item.key}
              >
                <h2>{item.label}</h2>

                {mode==='form'?
                  <>
                    {doc?.source_type==='upload'&&
                      <p className="muted eagle-resource-detail">
                        {doc.original_filename||
                          'Uploaded document'}
                      </p>
                    }

                    {doc?.source_type==='url'&&
                      <p className="muted eagle-resource-detail">
                        {doc.external_url}
                      </p>
                    }

                    {(!doc||
                      doc.source_type==='none')&&
                      <p className="muted">
                        No resource configured.
                      </p>
                    }

                    {doc&&
                      (
                        doc.source_type==='upload'||
                        doc.source_type==='url'
                      )&&
                      <button
                        type="button"
                        className="button"
                        onClick={()=>openResource(doc)}
                      >
                        {doc.source_type==='url'?
                          'Open':
                          'Download'}
                      </button>
                    }
                  </>:
                  <div className="eagle-resource-editor">
                    <p className="muted eagle-resource-detail">
                      Current source:{' '}
                      {doc?.source_type==='upload'?
                        (doc.original_filename||'Uploaded file'):
                      doc?.source_type==='url'?
                        'Web link':
                        'None'}
                    </p>

                    <div className="eagle-resource-source-controls">
                      <label className="eagle-resource-source-choice">
                        <input
                          type="radio"
                          name={`source-${item.key}`}
                          checked={draft.sourceType==='upload'}
                          onChange={()=>
                            updateDraft(item.key,{
                              sourceType:'upload'
                            })
                          }
                        />
                        <span>Upload a File</span>
                      </label>

                      <label className="eagle-resource-source-choice">
                        <input
                          type="radio"
                          name={`source-${item.key}`}
                          checked={draft.sourceType==='url'}
                          onChange={()=>
                            updateDraft(item.key,{
                              sourceType:'url'
                            })
                          }
                        />
                        <span>Web Link</span>
                      </label>

                      <label className="eagle-resource-source-choice">
                        <input
                          type="radio"
                          name={`source-${item.key}`}
                          checked={draft.sourceType==='none'}
                          onChange={()=>
                            updateDraft(item.key,{
                              sourceType:'none'
                            })
                          }
                        />
                        <span>Remove Source</span>
                      </label>
                    </div>

                    {draft.sourceType==='upload'&&
                      <label>
                        File
                        <input
                          type="file"
                          onChange={e=>
                            updateDraft(item.key,{
                              file:e.target.files?.[0]||null
                            })
                          }
                          disabled={savingKey===item.key}
                        />
                      </label>
                    }

                    {draft.sourceType==='url'&&
                      <label>
                        URL
                        <input
                          type="url"
                          value={draft.url}
                          onChange={e=>
                            updateDraft(item.key,{
                              url:e.target.value,
                              file:null
                            })
                          }
                          placeholder="https://"
                          disabled={savingKey===item.key}
                        />
                      </label>
                    }

                    <div className="eagle-resource-save-actions">
                      <button
                        type="button"
                        className="primary"
                        disabled={
                          savingKey===item.key||
                          !hasChanges(item.key)||
                          (
                            draft.sourceType==='upload'&&
                            !draft.file
                          )
                        }
                        onClick={()=>saveResource(item)}
                      >
                        {savingKey===item.key?
                          'Saving…':
                          'Save Changes'}
                      </button>
                    </div>
                  </div>
                }
              </section>;
            })}
          </div>
        }
      </>
    }

    {activeTab==='dignitaries'&&
      <EagleDignitariesPanel
        mode={mode}
        canEdit={canEdit}
        onDirtyChange={setDignitaryDirty}
      />
    }

    {activeTab==='script'&&
      <section className="card eagle-resource-placeholder">
        <h2>Script</h2>
          <EagleScriptPanel
            key={mode}
            mode={mode==='update'?'edit':'view'}
            canEdit={canEdit}
            onDirtyChange={setScriptDirty}
          />
      </section>
    }
  </section>;
}

function Calendar({me}:{me:any}){
  const [d,setD]=useState<any>();
  const [viewDate,setViewDate]=useState(
    ()=>{
      const now=new Date();

      return new Date(
        now.getFullYear(),
        now.getMonth(),
        1
      );
    }
  );

const [showAddEvent,setShowAddEvent]=useState(false);
const [showCopyEvent,setShowCopyEvent]=useState(false);
const [showSubscribe,setShowSubscribe]=useState(false);
const [showManagePlaces,setShowManagePlaces]=useState(false);
const [calendarUrlCopied,setCalendarUrlCopied]=useState(false);

  const canEdit=
    !!me?.isAdministrator||
    !!me?.permissions?.includes('EVT');

  const load=async()=>{
    try{
      const x=await api('/calendar');
      setD(x);
    }catch(e:any){
      setD({
        events:[],
        error:e?.message||
          'Unable to load the calendar.'
      });
    }
  };

  useEffect(()=>{
    load();
  },[]);

  if(!d)
    return <Page title="Calendar"><Loading/></Page>;

  if(d.error)
    return (
      <Page title="Calendar">
        <p className="error">{d.error}</p>
      </Page>
    );

  const year=viewDate.getFullYear();
  const month=viewDate.getMonth();

  const minimumDate=
    new Date(2020,0,1);

  const canGoPrevious=
    new Date(year,month-1,1)>=
    minimumDate;

  const firstDay=
    new Date(year,month,1).getDay();

  const daysInMonth=
    new Date(year,month+1,0).getDate();

  const weekCount=
    Math.ceil(
      (firstDay+daysInMonth)/7
    );

  const cellCount=
    weekCount*7;

  const previousMonthDays=
    new Date(year,month,0).getDate();

  const cells:any[]=[];

  for(let i=0;i<firstDay;i++){
    cells.push({
      day:
        previousMonthDays-firstDay+i+1,
      current:false,
      date:new Date(
        year,
        month-1,
        previousMonthDays-firstDay+i+1
      )
    });
  }

  for(let day=1;day<=daysInMonth;day++){
    cells.push({
      day,
      current:true,
      date:new Date(year,month,day)
    });
  }

  let nextDay=1;

  while(cells.length<cellCount){
    cells.push({
      day:nextDay,
      current:false,
      date:new Date(
        year,
        month+1,
        nextDay
      )
    });

    nextDay++;
  }

  const pad=(n:number)=>
    String(n).padStart(2,'0');

  const dateKey=(value:Date)=>{
    const d=new Date(
      value.getFullYear(),
      value.getMonth(),
      value.getDate()
    );

    return `${d.getFullYear()}-${
      pad(d.getMonth()+1)
    }-${pad(d.getDate())}`;
  };

  const dateOnly=(value:string|Date)=>{
    const date=
      value instanceof Date?
        value:
        new Date(value);

    return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    );
  };

  const today=
    dateOnly(new Date());

  const formatTime=(value:string)=>{
    const date=new Date(value);

    return date.toLocaleTimeString(
      'en-US',
      {
        hour:'numeric',
        minute:'2-digit'
      }
    );
  };

  const eventTypeClass=(type:string)=>{
    return (
      'calendar-event calendar-event-' +
      String(type||'Other')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g,'-')
    );
  };

  const eventInfo=(e:any,date:Date)=>{
    const start=dateOnly(e.start_at);
    const end=
      e.end_at?
        dateOnly(e.end_at):
        start;

    const current=dateOnly(date);

    const startsToday=
      current.getTime()===start.getTime();

    const endsToday=
      current.getTime()===end.getTime();

    const multiDay=
      start.getTime()!==end.getTime();

    if(Number(e.all_day)){
      return {
        bar:true,
        text:'All Day'
      };
    }

    if(!multiDay){
      return {
        bar:false,
        text:
          `${formatTime(e.start_at)} – `+
          `${formatTime(e.end_at)}`
      };
    }

    if(startsToday){
      return {
        bar:true,
        text:formatTime(e.start_at)
      };
    }

    if(endsToday){
      return {
        bar:true,
        text:formatTime(e.end_at)
      };
    }

    return {
      bar:true,
      text:'All Day'
    };
  };

  const eventsForDay=(date:Date)=>
    (d.events||[])
      .filter((e:any)=>{
        const start=
          dateOnly(e.start_at);

        const end=
          e.end_at?
            dateOnly(e.end_at):
            start;

        const current=
          dateOnly(date);

        return (
          current.getTime()>=start.getTime()&&
          current.getTime()<=end.getTime()
        );
      })
      .sort((a:any,b:any)=>{
        const aInfo=
          eventInfo(a,date);

        const bInfo=
          eventInfo(b,date);

        if(aInfo.bar!==bInfo.bar)
          return aInfo.bar?
            -1:
            1;

        const startA=
          new Date(a.start_at).getTime();

        const startB=
          new Date(b.start_at).getTime();

        if(startA!==startB)
          return startA-startB;

        const endA=
          a.end_at?
            new Date(a.end_at).getTime():
            Number.MAX_SAFE_INTEGER;

        const endB=
          b.end_at?
            new Date(b.end_at).getTime():
            Number.MAX_SAFE_INTEGER;

        if(endA!==endB)
          return endA-endB;

        return String(a.title||'')
          .localeCompare(
            String(b.title||'')
          );
      });

  const monthName=
    viewDate.toLocaleString(
      'en-US',
      {month:'long'}
    );

  const goMonth=(delta:number)=>{
    const next=
      new Date(year,month+delta,1);

    if(next<minimumDate)
      return;

    setViewDate(next);
  };

  const goYear=(delta:number)=>{
    const next=
      new Date(year+delta,month,1);

    if(next<minimumDate)
      return;

    setViewDate(next);
  };

  return <Page
    title="Calendar"
  >

    <div className="calendar-navigation">
      <button
        type="button"
        className="button secondary"
        disabled={!canGoPrevious}
        onClick={()=>{
          goYear(-1);
        }}
        title="Previous year"
      >
        <span className="calendar-navigation-glyph">«</span>
      </button>

      <button
        type="button"
        className="button secondary"
        disabled={!canGoPrevious}
        onClick={()=>{
          goMonth(-1);
        }}
        title="Previous month"
      >
        <span className="calendar-navigation-glyph">‹</span>
      </button>

      <div className="calendar-month-title">
        {monthName} {year}
      </div>

      <button
        type="button"
        className="button secondary"
        onClick={()=>{
          goMonth(1);
        }}
        title="Next month"
      >
        <span className="calendar-navigation-glyph">›</span>
      </button>

      <button
        type="button"
        className="button secondary"
        onClick={()=>{
          goYear(1);
        }}
        title="Next year"
      >
        <span className="calendar-navigation-glyph">»</span>
      </button>
    </div>

{canEdit&&
  <div className="calendar-top-actions calendar-top-actions-manage">
    <button
      type="button"
      className="button"
      onClick={()=>{
        setShowAddEvent(true);
      }}
    >
      Add Event
    </button>

    <button
      type="button"
      className="button"
      onClick={()=>{
        setShowCopyEvent(true);
      }}
    >
      Copy Event
    </button>

    <button
      type="button"
      className="button"
      onClick={()=>{
        setShowManagePlaces(true);
      }}
    >
      Manage Places
    </button>
  </div>
}

    <div className="calendar-grid-wrap">
      <div className="calendar-grid">

        {[
          'Sun',
          'Mon',
          'Tue',
          'Wed',
          'Thu',
          'Fri',
          'Sat'
        ].map(day=>
          <div
            className="calendar-weekday"
            key={day}
          >
            {day}
          </div>
        )}

{cells.map((cell:any,i:number)=>{
  const events=
    cell.current?
      eventsForDay(cell.date):
      [];

  const today=
    dateOnly(new Date());

  const isToday=
    cell.current&&
    cell.date.getTime()===today.getTime();

  return <div
  className={
    'calendar-day '+
    (
      cell.current?
        'calendar-day-current':
        'calendar-day-adjacent'
    )
  }
  key={i}
>
  <div className="calendar-day-number">
    {isToday?
      <span className="calendar-day-number-value">
        {cell.day}
      </span>:
      cell.day
    }
  </div>

            {cell.current&&
              <div className="calendar-day-events">
                {events.map((e:any)=>{
                  const info=
                    eventInfo(
                      e,
                      cell.date
                    );

                  return <Link
                    to={
                      '/calendar/'+e.id
                    }
                    className={
                      eventTypeClass(
                        e.event_type
                      )+
                      (
                        info.bar?
                          ' calendar-event-bar':
                          ' calendar-event-timed'
                      )
                    }
                    key={e.id}
                  >
                    <div className="calendar-event-title">
                      {e.title}
                    </div>

                    <div className="calendar-event-time">
                      {info.text}
                    </div>
                  </Link>;
                })}
              </div>
            }
          </div>;
        })}
      </div>
    </div>

    <div className="calendar-bottom-subscribe">
      <button
        type="button"
        className="button"
        onClick={()=>{
          setCalendarUrlCopied(false);
          setShowSubscribe(true);
        }}
      >
        Subscribe
      </button>
    </div>

    {showAddEvent&&
      <div
        className="modal-backdrop"
        onMouseDown={e=>{
          if(
            e.target===
            e.currentTarget
          )
            setShowAddEvent(false);
        }}
      >
        <div
          className="modal-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-event-title"
        >
          <div className="modal-header">
            <h2 id="add-event-title">
              Add Event
            </h2>

            <button
              type="button"
              className="modal-close"
              onClick={()=>{
                setShowAddEvent(false);
              }}
              aria-label="Close"
            >
              ×
            </button>
          </div>

          <EventForm
            me={me}
            onSaved={()=>{
              setShowAddEvent(false);
              load();
            }}
            onCancel={()=>{
              setShowAddEvent(false);
            }}
          />
        </div>
      </div>
    }

    {showCopyEvent&&
  <CopyEventModal
    events={d.events||[]}
    onSaved={()=>{
      setShowCopyEvent(false);
      load();
    }}
    onCancel={()=>{
      setShowCopyEvent(false);
    }}
  />
}

    {showManagePlaces&&
  <ManagePlacesModal
    onClose={()=>{
      setShowManagePlaces(false);
    }}
  />
}

    {showSubscribe&&
  <div
    className="modal-backdrop"
    onMouseDown={e=>{
      if(
        e.target===
        e.currentTarget
      )
        setShowSubscribe(false);
    }}
  >
    <div
      className="modal-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscribe-calendar-title"
    >
      <div className="modal-header">
        <h2 id="subscribe-calendar-title">
          Subscribe to Calendar
        </h2>

        <button
          type="button"
          className="modal-close"
          onClick={()=>{
            setShowSubscribe(false);
          }}
          aria-label="Close"
        >
          ×
        </button>
      </div>

      <section className="calendar-subscribe-section">
        <h3>Apple Calendar</h3>

        <ol>
          <li>
            Tap <strong>Subscribe with Apple Calendar</strong>.
          </li>
          <li>
            Follow the prompt to subscribe.
          </li>
        </ol>

        <a
          className="button"
          href={
            'webcal://'+
            window.location.host+
            '/api/calendar.ics'
          }
        >
          Subscribe with Apple Calendar
        </a>
      </section>

      <section className="calendar-subscribe-section">
        <h3>Google Calendar</h3>

        <ol>
          <li>
            Visit <strong>calendar.google.com on a computer</strong>.
          </li>
          <li>
            Go to <strong>Other calendars → + → From URL</strong>.
          </li>
          <li>
            Enter the Troop 690 calendar address.
          </li>
          <li>
            Click <strong>Add calendar</strong>.
          </li>
        </ol>

        <button
          type="button"
          className="button"
          onClick={async()=>{
            try{
              await navigator.clipboard.writeText(
                window.location.origin+
                '/api/calendar.ics'
              );
              setCalendarUrlCopied(true);
              setTimeout(()=>{
                setCalendarUrlCopied(false);
              },2000);
            }catch{
              setCalendarUrlCopied(false);
            }
          }}
        >
          {calendarUrlCopied?
            'Calendar Address Copied':
            'Copy Calendar Address'
          }
        </button>
      </section>
    </div>
  </div>
}
  </Page>
}

function ManagePlacesModal({
  onClose
}:{
  onClose:()=>void
}){
  const [places,setPlaces]=
    useState<any[]>([]);

  const [editingPlace,setEditingPlace]=
    useState<number|null>(null);

  const [newPlace,setNewPlace]=
    useState({
      name:'',
      address:''
    });

  const [msg,setMsg]=
    useState('');

  const load=async()=>{
    try{
      const p=
        await api('/admin/places');

      setPlaces(
        (p.places||[])
          .sort((x:any,y:any)=>
            `${x.name} ${x.address}`
              .localeCompare(
                `${y.name} ${y.address}`
              )
          )
      );
    }catch(e:any){
      setMsg(
        e?.message||
        'Unable to load places.'
      );
    }
  };

  useEffect(()=>{
    load();
  },[]);

  const showMessage=(text:string)=>{
    setMsg(text);

    setTimeout(()=>{
      setMsg('');
    },1800);
  };

  const createPlace=async(
    e:React.FormEvent
  )=>{
    e.preventDefault();

    try{
      const r=await post(
        '/admin/places',
        newPlace
      );

      setNewPlace({
        name:'',
        address:''
      });

      await load();

      showMessage(
        `Created ${r.place?.name||'place'}`
      );
    }catch(e:any){
      setMsg(
        e?.message||
        'Unable to create place.'
      );

      setTimeout(
        ()=>setMsg(''),
        2200
      );
    }
  };

  const savePlace=async(
    place:any
  )=>{
    try{
      await put(
        '/admin/places/'+place.id,
        {
          name:place.name,
          address:place.address
        }
      );

      setEditingPlace(null);

      await load();

      showMessage('Saved');
    }catch(e:any){
      setMsg(
        e?.message||
        'Unable to save place.'
      );

      setTimeout(
        ()=>setMsg(''),
        2200
      );
    }
  };

  const deletePlace=async(
    id:number
  )=>{
    if(!confirm(
      'Are you sure you want to delete this place? This will not change any existing events.'
    ))
      return;

    try{
      const r=await fetch(
        '/api/admin/places/'+id,
        {
          method:'DELETE',
          credentials:'include'
        }
      );

      if(!r.ok){
        const x=
          await r.json()
            .catch(()=>({}));

        setMsg(
          x.error||
          'Delete failed'
        );

        setTimeout(
          ()=>setMsg(''),
          2200
        );

        return;
      }

      await load();

      showMessage('Deleted');
    }catch(e:any){
      setMsg(
        e?.message||
        'Unable to delete place.'
      );

      setTimeout(
        ()=>setMsg(''),
        2200
      );
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e=>{
        if(
          e.target===
          e.currentTarget
        )
          onClose();
      }}
    >
      <div
        className="modal-card manage-places-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-places-title"
      >
        <div className="modal-header">
          <h2 id="manage-places-title">
            Manage Places
          </h2>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form
          className="manage-place-form"
          onSubmit={createPlace}
        >
          <label>
            Place Name
            <input
              value={newPlace.name}
              onChange={e=>
                setNewPlace({
                  ...newPlace,
                  name:e.target.value
                })
              }
              required
            />
          </label>

          <label>
            Address
            <input
              value={newPlace.address}
              onChange={e=>
                setNewPlace({
                  ...newPlace,
                  address:e.target.value
                })
              }
              required
            />
          </label>

          <button
            className="primary admin-action-button"
            type="submit"
          >
            Add Place
          </button>
        </form>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Place Name</th>
                <th>Address</th>
                <th>Options</th>
              </tr>
            </thead>

            <tbody>
              {places.map((place:any)=>
                <tr key={place.id}>
                  <td>
                    {editingPlace===place.id?
                      <input
                        value={place.name}
                        onChange={e=>
                          setPlaces(
                            places.map(x=>
                              x.id===place.id?
                                {
                                  ...x,
                                  name:
                                    e.target.value
                                }:
                                x
                            )
                          )
                        }
                      />:
                      <b>{place.name}</b>
                    }
                  </td>

                  <td>
                    {editingPlace===place.id?
                      <input
                        value={place.address}
                        onChange={e=>
                          setPlaces(
                            places.map(x=>
                              x.id===place.id?
                                {
                                  ...x,
                                  address:
                                    e.target.value
                                }:
                                x
                            )
                          )
                        }
                      />:
                      place.address
                    }
                  </td>

                  <td>
                    <div className="admin-action-row">
                      {editingPlace===place.id?
                        <>
                          <button
                            type="button"
                            className="primary admin-action-button"
                            onClick={()=>
                              savePlace(place)
                            }
                          >
                            Save
                          </button>

                          <button
                            type="button"
                            className="admin-action-button"
                            onClick={()=>{
                              setEditingPlace(null);

                              load().catch(e=>
                                setMsg(
                                  e.message
                                )
                              );
                            }}
                          >
                            Cancel
                          </button>
                        </>:
                        <>
                          <button
                            type="button"
                            className="admin-action-button"
                            onClick={()=>
                              setEditingPlace(
                                place.id
                              )
                            }
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="admin-action-button"
                            onClick={()=>
                              deletePlace(
                                place.id
                              )
                            }
                          >
                            Delete
                          </button>
                        </>
                      }
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {msg&&
          <div className="toast manage-places-modal-toast">
            {msg}
          </div>
        }
      </div>
    </div>
  );
}

function CopyEventModal({
  events,
  onSaved,
  onCancel
}:{
  events:any[],
  onSaved:()=>void,
  onCancel:()=>void
}){
  const pad=(n:number)=>
    String(n).padStart(2,'0');

  const dateKey=(date:Date)=>{
    return `${
      date.getFullYear()
    }-${
      pad(date.getMonth()+1)
    }-${
      pad(date.getDate())
    }`;
  };

  const oneDayEvents=
    [...events]
      .filter((e:any)=>{
        if(!e.start_at||!e.end_at)
          return false;

        return (
          String(e.start_at).slice(0,10)===
          String(e.end_at).slice(0,10)
        );
      })
      .sort((a:any,b:any)=>
        String(b.start_at)
          .localeCompare(
            String(a.start_at)
          )
      );

  const [sourceId,setSourceId]=useState(
    oneDayEvents.length?
      String(oneDayEvents[0].id):
      ''
  );

  const [viewDate,setViewDate]=useState(()=>{
    const source=
      oneDayEvents[0];

    if(source){
      const parts=
        String(source.start_at)
          .slice(0,10)
          .split('-')
          .map(Number);

      return new Date(
        parts[0],
        parts[1]-1,
        1
      );
    }

    const now=new Date();

    return new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );
  });

  const [selectedDates,setSelectedDates]=
    useState<string[]>([]);

  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');

  const source=
    oneDayEvents.find(
      (e:any)=>String(e.id)===sourceId
    );

  const year=viewDate.getFullYear();
  const month=viewDate.getMonth();

  const firstDay=
    new Date(
      year,
      month,
      1
    ).getDay();

  const daysInMonth=
    new Date(
      year,
      month+1,
      0
    ).getDate();

  const previousMonthDays=
    new Date(
      year,
      month,
      0
    ).getDate();

  const cells:any[]=[];

  for(let i=0;i<firstDay;i++){
    cells.push({
      day:
        previousMonthDays-
        firstDay+
        i+
        1,
      current:false,
      date:new Date(
        year,
        month-1,
        previousMonthDays-
        firstDay+
        i+
        1
      )
    });
  }

  for(let day=1;day<=daysInMonth;day++){
    cells.push({
      day,
      current:true,
      date:new Date(
        year,
        month,
        day
      )
    });
  }

  while(cells.length%7!==0){
    const day=
      cells.length-
      firstDay-
      daysInMonth+
      1;

    cells.push({
      day,
      current:false,
      date:new Date(
        year,
        month+1,
        day
      )
    });
  }

  const toggleDate=(date:Date)=>{
    const key=dateKey(date);

    setSelectedDates(
      current=>
        current.includes(key)?
          current.filter(
            x=>x!==key
          ):
          [...current,key]
    );
  };

  const changeMonth=(delta:number)=>{
    setViewDate(
      current=>
        new Date(
          current.getFullYear(),
          current.getMonth()+delta,
          1
        )
    );
  };

  const monthName=
    viewDate.toLocaleString(
      'en-US',
      {month:'long'}
    );

  const save=async()=>{
    setError('');

    if(!source){
      setError(
        'Select an event to copy.'
      );
      return;
    }

    if(!selectedDates.length){
      setError(
        'Select at least one date.'
      );
      return;
    }

    setSaving(true);

    try{
      await post(
        '/admin/events/copy',
        {
          source_event_id:Number(
            source.id
          ),
          dates:
            [...selectedDates].sort()
        }
      );

      onSaved();
    }catch(err:any){
      setError(
        err?.message||
        'Unable to copy event.'
      );
    }finally{
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e=>{
        if(
          e.target===
          e.currentTarget
        )
          onCancel();
      }}
    >
      <div
        className="modal-card copy-event-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="copy-event-title"
      >
        <div className="modal-header">
          <h2 id="copy-event-title">
            Copy Event
          </h2>

          <button
            type="button"
            className="modal-close"
            onClick={onCancel}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {error&&
          <div className="error">
            {error}
          </div>
        }

        {!oneDayEvents.length?
          <p className="muted">
            There are no one-day events
            available to copy.
          </p>:
          <>
            <label>
              Event to copy
              <select
                value={sourceId}
                onChange={e=>
                  setSourceId(e.target.value)
                }
              >
                {oneDayEvents.map(
                  (e:any)=>
                    <option
                      key={e.id}
                      value={e.id}
                    >
                      {String(
                        e.start_at
                      ).slice(0,10)}
                      {' ('}
                      {e.title}
                      {')'}
                    </option>
                )}
              </select>
            </label>

            <div className="copy-event-calendar-head">
              <button
                type="button"
                className="button secondary"
                onClick={()=>{
                  changeMonth(-1);
                }}
              >
                ‹
              </button>

              <div>
                {monthName} {year}
              </div>

              <button
                type="button"
                className="button secondary"
                onClick={()=>{
                  changeMonth(1);
                }}
              >
                ›
              </button>
            </div>

            <div className="copy-event-calendar">
              {[
                'Sun',
                'Mon',
                'Tue',
                'Wed',
                'Thu',
                'Fri',
                'Sat'
              ].map(day=>
                <div
                  className="copy-event-weekday"
                  key={day}
                >
                  {day}
                </div>
              )}

              {cells.map(
                (cell:any,i:number)=>{
                  const key=
                    dateKey(cell.date);

                  const checked=
                    selectedDates.includes(
                      key
                    );

                  return (
                    <label
                      className={
                        'copy-event-day '+
                        (
                          cell.current?
                            '':
                            'copy-event-day-adjacent '
                        )+
                        (
                          checked?
                            'copy-event-day-selected':
                            ''
                        )
                      }
                      key={i}
                    >
                      <span>
                        {cell.day}
                      </span>

                      {cell.current&&
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={()=>{
                            toggleDate(
                              cell.date
                            );
                          }}
                        />
                      }
                    </label>
                  );
                }
              )}
            </div>

            <p className="muted">
              {selectedDates.length?
                `${selectedDates.length} date${
                  selectedDates.length===1?
                    '':
                    's'
                } selected.`:
                'Select the dates where you want a new copy of this event.'}
            </p>

            <div className="button-row">
              <button
                type="button"
                className="primary"
                disabled={saving}
                onClick={save}
              >
                {saving?
                  'Copying…':
                  'Copy Event'}
              </button>

              <button
                type="button"
                onClick={onCancel}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </>
        }
      </div>
    </div>
  );
}

const attendanceName=(person:any)=>{
  const parts:string[]=[];

  if(String(person?.prefix||'').trim())
    parts.push(String(person.prefix).trim());

  if(String(person?.first_name||'').trim())
    parts.push(String(person.first_name).trim());

  const middle=String(person?.middle_name||'').trim();

  if(middle)
    parts.push(
      middle.endsWith('.')?
        middle:
        middle.charAt(0)+'.'
    );

  if(String(person?.last_name||'').trim())
    parts.push(String(person.last_name).trim());

  if(String(person?.suffix||'').trim())
    parts.push(String(person.suffix).trim());

  return parts.join(' ');
};

const attendanceSort=(a:any,b:any)=>{
  const last=
    String(a.last_name||'')
      .localeCompare(
        String(b.last_name||'')
      );

  if(last)
    return last;

  const first=
    String(a.first_name||'')
      .localeCompare(
        String(b.first_name||'')
      );

  if(first)
    return first;

  return String(a.suffix||'')
    .localeCompare(
      String(b.suffix||'')
    );
};

const downloadAttendanceFile=async(
  path:string,
  fallbackName:string
)=>{
  const r=await fetch(
    '/api'+path,
    {
      credentials:'include'
    }
  );

  const blob=await r.blob();

  if(!r.ok){
    let message=`HTTP ${r.status}`;

    try{
      const text=await blob.text();
      const data=JSON.parse(text);

      message=
        data?.error||
        text||
        message;
    }catch{}

    throw new Error(message);
  }

  const cd=
    r.headers.get(
      'content-disposition'
    )||'';

  const match=
    cd.match(
      /filename="?([^";]+)"?/i
    );

  const filename=
    match?.[1]||
    fallbackName;

  const url=
    URL.createObjectURL(blob);

  const a=
    document.createElement('a');

  a.href=url;
  a.download=filename;

  document.body.appendChild(a);

  a.click();
  a.remove();

  setTimeout(()=>{
    URL.revokeObjectURL(url);
  },1000);
};

function EventPermissionModal({
  eventId,
  youth,
  onDone,
  onCancel
}:{
  eventId:number,
  youth:any,
  onDone:()=>void,
  onCancel:()=>void
}){
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');

  const submit=async()=>{
    setSaving(true);
    setError('');

    try{
      await post(
        '/permissions/sign',
        {
          eventId,
          scoutPersonId:Number(
            youth.id
          ),
          signature:''
        }
      );

      onDone();
    }catch(err:any){
      setError(
        err?.message||
        'Unable to give permission.'
      );
    }finally{
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e=>{
        if(
          e.target===e.currentTarget&&
          !saving
        )
          onCancel();
      }}
    >
      <div
        className="modal-card event-permission-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-permission-title"
      >
        <div className="modal-header">
          <h2 id="event-permission-title">
            Informed Consent, Release Agreement, and Authorization
          </h2>

          <button
            type="button"
            className="modal-close"
            onClick={onCancel}
            disabled={saving}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <p>
          I understand that participation in Scouting activities involves the risk of personal injury, including death, due to the physical, mental, and emotional challenges in the activities offered. Information about those activities may be obtained from the venue, activity coordinators, or local council. I also understand that participation in these activities is entirely voluntary and requires participants to follow instructions and abide by all applicable rules and the standards of conduct.
        </p>

        <p>
          In case of an emergency involving my child, I understand that efforts will be made to contact me. In the event I cannot be reached, permission is hereby given to the medical provider to secure proper treatment, including hospitalization, anesthesia, surgery, or injections of medication for my child. Medical providers are authorized to disclose protected health information to the adult in charge and/ or any physician or health care provider involved in providing medical care to the participant. Protected Health Information/Confidential Health Information (PHI/CHI) under the Standards for Privacy of Individually Identifiable Health Information, 45 C.F.R. §§160.103, 164.501, etc. seq., as amended from time to time, includes examination findings, test results, and treatment provided for purposes of medical evaluation of the participant, follow-up and communication with the participant’s parents or guardian, and/or determination of the participant’s ability to continue in the program activities.
        </p>

        <p className="event-permission-bold">
          With appreciation of the dangers and risks associated with programs and activities including preparations for and transportation to and from the activity, on my own behalf and/or on behalf of my child, I hereby fully and completely release and waive any and all claims for personal injury, death, or loss that may arise against Scouting America, the local council, the activity coordinators, and all employees, volunteers, related parties, or other organizations associated with any program or activity.
        </p>

        <p className="event-permission-italic">
          By clicking 'Agree,' I acknowledge and agree that my action constitutes a binding legal agreement and serves as my electronic signature under applicable law.
        </p>

        {error&&
          <p className="error">
            {error}
          </p>
        }

        <div className="button-row">
          <button
            type="button"
            className="button secondary"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="button"
            className="button primary"
            onClick={submit}
            disabled={saving}
          >
            {saving?
              'Submitting…':
              'Agree'}
          </button>
        </div>
      </div>
    </div>
  );
}

function EventAttendanceManagerModal({
  eventId,
  ended,
  onDone,
  onCancel
}:{
  eventId:number,
  ended:boolean,
  onDone:()=>void,
  onCancel:()=>void
}){
  const [members,setMembers]=
    useState<any[]>([]);

  const [loading,setLoading]=
    useState(true);

  const [saving,setSaving]=
    useState(false);

  const [error,setError]=
    useState('');

  const [draggedId,setDraggedId]=
    useState<number|null>(null);

  const load=async()=>{
    setLoading(true);
    setError('');

    try{
      const data=await api(
        '/events/'+eventId+
        '/attendance'
      );

      setMembers(
        [...(data.members||[])]
          .sort(attendanceSort)
      );
    }catch(err:any){
      setError(
        err?.message||
        'Unable to load attendance.'
      );
    }finally{
      setLoading(false);
    }
  };

  useEffect(()=>{
    load();
  },[eventId]);

  const move=(response:string)=>{
    if(draggedId==null)
      return;

    setMembers(prev=>
      prev.map(member=>
        Number(member.id)===draggedId?
          {
            ...member,
            response
          }:
          member
      )
    );

    setDraggedId(null);
  };

  const save=async()=>{
    setSaving(true);
    setError('');

    try{
      await post(
        '/events/'+eventId+
        '/attendance/manage',
        {
          members:
            members.map(member=>({
              personId:Number(member.id),
              response:
                String(
                  member.response||'Unsure'
                )
            }))
        }
      );

      onDone();
    }catch(err:any){
      setError(
        err?.message||
        'Unable to save attendance.'
      );
    }finally{
      setSaving(false);
    }
  };

  const columns=[
    ['Yes','Attending'],
    ['No','Not Attending'],
    ['Unsure','Unsure']
  ];

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e=>{
        if(
          e.target===e.currentTarget&&
          !saving
        )
          onCancel();
      }}
    >
      <div
        className="modal-card attendance-manager-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="attendance-manager-title"
      >
        <div className="modal-header">
          <h2 id="attendance-manager-title">
            Take Attendance
          </h2>

          <button
            type="button"
            className="modal-close"
            onClick={onCancel}
            disabled={saving}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {error&&
          <p className="error">
            {error}
          </p>
        }

        {loading?
          <Loading/>:
          <div className="attendance-manager-grid">
            {columns.map(
              ([response,title])=>{
                const items=
                  members.filter(
                    member=>
                      String(
                        member.response||
                        'Unsure'
                      )===response
                  );

                return (
                  <section
                    className="attendance-manager-column"
                    key={response}
                    onDragOver={e=>
                      e.preventDefault()
                    }
                    onDrop={e=>{
                      e.preventDefault();
                      move(response);
                    }}
                  >
                    <h3>{title}</h3>

                    <div className="attendance-manager-list">
                      {items.map(member=>
                        <div
                          className="attendance-manager-person"
                          key={member.id}
                          draggable
                          onDragStart={()=>
                            setDraggedId(
                              Number(
                                member.id
                              )
                            )
                          }
                          onDragEnd={()=>
                            setDraggedId(null)
                          }
                        >
                          {attendanceName(member)}
                        </div>
                      )}
                    </div>
                  </section>
                );
              }
            )}
          </div>
        }

        <div className="button-row">
          <button
            type="button"
            className="button secondary"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="button"
            className="button primary"
            onClick={save}
            disabled={loading||saving}
          >
            {saving?
              'Saving…':
              'Save Attendance'}
          </button>
        </div>
      </div>
    </div>
  );
}

function EventPermissionsManagerModal({
  eventId,
  onDone,
  onCancel
}:{
  eventId:number,
  onDone:()=>void,
  onCancel:()=>void
}){
  const [youth,setYouth]=
    useState<any[]>([]);

  const [loading,setLoading]=
    useState(true);

  const [error,setError]=
    useState('');

  const [exporting,setExporting]=
    useState(false);

  const load=async()=>{
    setLoading(true);
    setError('');

    try{
      const [
        permissions,
        checkoffs
      ]=await Promise.all([
        api(
          '/events/'+eventId+
          '/permissions'
        ),
        api(
          '/events/'+eventId+
          '/permission-checkoffs'
        )
      ]);

      const states=
        checkoffs.checkoffs||{};

      setYouth(
        (permissions.youth||[])
          .map((row:any)=>({
            ...row,
            checked:
              states[String(row.id)]===true
          }))
      );
    }catch(err:any){
      setError(
        err?.message||
        'Unable to load permissions.'
      );
    }finally{
      setLoading(false);
    }
  };

  useEffect(()=>{
    load();
  },[eventId]);

  const setChecked=async(
    id:number,
    checked:boolean
  )=>{
    setYouth(prev=>
      prev.map(row=>
        Number(row.id)===id?
          {...row,checked}:
          row
      )
    );

    try{
      await put(
        '/events/'+eventId+
        '/permission-checkoffs',
        {
          scoutPersonId:id,
          checked
        }
      );
    }catch(err:any){
      setYouth(prev=>
        prev.map(row=>
          Number(row.id)===id?
            {
              ...row,
              checked:!checked
            }:
            row
        )
      );

      setError(
        err?.message||
        'Unable to save the checkbox.'
      );
    }
  };

  const exportOne=async(
    row:any
  )=>{
    try{
      await downloadAttendanceFile(
        '/events/'+
        eventId+
        '/permissions/'+
        row.id+
        '/export',
        'permission.pdf'
      );
    }catch(err:any){
      setError(
        err?.message||
        'Unable to export the permission.'
      );
    }
  };

  const exportAll=async()=>{
    setExporting(true);

    try{
      await downloadAttendanceFile(
        '/events/'+
        eventId+
        '/permissions/export-all',
        'permissions.zip'
      );
    }catch(err:any){
      setError(
        err?.message||
        'Unable to export permissions.'
      );
    }finally{
      setExporting(false);
    }
  };

  const signedCount=
    youth.filter(
      row=>row.hasPermission
    ).length;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e=>{
        if(e.target===e.currentTarget)
          onCancel();
      }}
    >
      <div
        className="modal-card event-permissions-manager-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-permissions-title"
      >
        <div className="modal-header">
          <h2 id="event-permissions-title">
            Review Permissions
          </h2>

          <button
            type="button"
            className="modal-close"
            onClick={onCancel}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="attendance-manager-modal-actions">
          <button
            type="button"
            className="button"
            onClick={exportAll}
            disabled={
              loading||
              exporting||
              signedCount===0
            }
          >
            {exporting?
              'Exporting…':
              'Export All'}
          </button>
        </div>

        {error&&
          <p className="error">
            {error}
          </p>
        }

        {loading?
          <Loading/>:
          !youth.length?
            <p className="muted">
              No youth are currently marked Yes for this event.
            </p>:
            <div className="event-permissions-list">
              {youth.map(row=>
                <div
                  className="event-permissions-row"
                  key={row.id}
                >
                  <span className="event-permissions-name">
                    {attendanceName(row)}
                  </span>

                  {row.hasPermission?
                    <button
                      type="button"
                      className="button"
                      onClick={()=>
                        exportOne(row)
                      }
                    >
                      Export
                    </button>:
                    <input
                      type="checkbox"
                      aria-label={
                        `Permission received for ${attendanceName(row)}`
                      }
                      checked={!!row.checked}
                      onChange={e=>
                        setChecked(
                          Number(row.id),
                          e.target.checked
                        )
                      }
                    />
                  }
                </div>
              )}
            </div>
        }

        <div className="button-row">
          <button
            type="button"
            className="button secondary"
            onClick={onDone}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function EventAttendancePanel({
  eventId,
  event,
  me,
  viewAsActive,
  viewAsRole
}:{
  eventId:number,
  event:any,
  me:any,
  viewAsActive?:boolean,
  viewAsRole?:string
}){
  const [data,setData]=
    useState<any>();

  const [loaded,setLoaded]=
  useState(false);

  const [attendanceModalOpen,setAttendanceModalOpen]=
    useState(false);

  const [permissionsModalOpen,setPermissionsModalOpen]=
    useState(false);

  const [permissionYouthId,setPermissionYouthId]=
    useState<number|null>(null);

  const [busyId,setBusyId]=
    useState<number|null>(null);

  const [error,setError]=
    useState('');

const load=async()=>{
    try{
      const attendance=
        await api(
          '/events/'+eventId+
          '/attendance'
        );

      let permissions:any={
        members:[]
      };

      try{
        permissions=
          await api(
            '/events/'+eventId+
            '/my-permissions'
          );
      }catch{
      }

      const permissionMap=
        new Map<number,any>(
          (permissions.members||[]).map(
            (member:any)=>[
              Number(member.id),
              member
            ]
          )
        );

      const familySource=
        attendance.manager?
          (attendance.familyMembers||[]):
          (attendance.members||[]);

      const familyMembers=
        familySource.map(
          (member:any)=>({
            ...member,
            permissionSigned:
              !!permissionMap.get(
                Number(member.id)
              )?.permissionSigned
          })
        );

      setData({
        ...attendance,

        members:
          (attendance.members||[])
            .map((member:any)=>({
              ...member,
              permissionSigned:
                !!permissionMap.get(
                  Number(member.id)
                )?.permissionSigned
            })),

        familyMembers
      });
  }catch(err:any){
    setData(null);
    setError(
      err?.message||
      'Unable to load attendance.'
    );
  }finally{
    setLoaded(true);
  }
};
  
  useEffect(()=>{
    load();
  },[eventId]);

  const ended=
    !!event.end_at&&
    new Date(event.end_at).getTime()<=Date.now();

  const setResponse=async(
    personId:number,
    response:string
  )=>{
    setBusyId(personId);
    setError('');

    try{
      await post(
        '/events/'+eventId+
        '/attendance',
        {
          personId,
          response
        }
      );

      await load();
    }catch(err:any){
      setError(
        err?.message||
        'Unable to update attendance.'
      );
    }finally{
      setBusyId(null);
    }
  };

if(!loaded||!data)
  return null;

const manager=
  !!data.manager&&
  (
    !viewAsActive||
    !!me?.permissions?.includes('EVT')||
    !!me?.permissions?.includes('ATTM')
  );

const permissionEnabled=
  ['Summer Camp','Trip'].includes(
    String(event.event_type||'')
  );

const members=
  [...(data.members||[])]
    .sort(attendanceSort);

const familyMembers=
  [...(data.familyMembers||[])]
    .sort(attendanceSort);

const attendanceVisible=
  !viewAsActive||
  (
    (
      viewAsRole==='Adult'||
      viewAsRole==='Adult Leader'
    )&&
    familyMembers.length>0
  );

  return (
    <>
{attendanceVisible&&
  (manager||familyMembers.length>0)&&
  <section className="event-attendance card">
          <div className="event-attendance-header">
            <div>
              <h2>Attendance</h2>
            </div>

{manager&&
  <div className="event-attendance-manager-actions">
    <button
      type="button"
      className="button"
      onClick={()=>
        setAttendanceModalOpen(true)
      }
    >
      Open Attendance
    </button>

    {permissionEnabled&&
      <button
        type="button"
        className="button"
        onClick={()=>
          setPermissionsModalOpen(true)
        }
      >
        Open Permissions
      </button>
    }
  </div>
}
          </div>

{familyMembers.length>0&&
  <div className="event-family-attendance">
    {familyMembers.map(member=>{
                const isYouth=
                  Number(member.adult)===0;

                const response=
                  String(
                    member.response||
                    'Unsure'
                  );

                const permissionSigned=
                  !!member.permissionSigned;

                return (
                  <div
                    className="event-family-attendance-row"
                    key={member.id}
                  >
                    <div className="event-family-attendance-person">
                      {attendanceName(member)}
                    </div>

                    <div className="event-family-attendance-controls">
                      {!ended?
                        <div className="attendance-choice-group">
                          {[
                            'Yes',
                            'Unsure',
                            'No'
                          ].map(choice=>
                            <button
                              type="button"
                              key={choice}
                              className={
                                'button attendance-choice '+
                                (
                                  response===choice?
                                    'selected':
                                    ''
                                )
                              }
                              disabled={
                                busyId===
                                Number(member.id)
                              }
                              onClick={()=>
                                setResponse(
                                  Number(member.id),
                                  choice
                                )
                              }
                            >
                              {choice}
                            </button>
                          )}
                        </div>:
                        <span className="attendance-readonly">
                          {response}
                        </span>
                      }

                      {permissionEnabled&&
                       isYouth&&
                       permissionSigned&&
                        <button
                          type="button"
                          className="button attendance-permission-button attendance-revoke-button"
                          onClick={async()=>{
                            if(!confirm(
                              `Revoke permission for ${attendanceName(member)}?`
                            ))
                              return;

                            try{
                              await post(
                                '/permissions/revoke',
                                {
                                  eventId,
                                  scoutPersonId:
                                    Number(member.id)
                                }
                              );

                              await load();
                            }catch(err:any){
                              setError(
                                err?.message||
                                'Unable to revoke permission.'
                              );
                            }
                          }}
                        >
                          Revoke Permission
                        </button>
                      }

{permissionEnabled&&
 isYouth&&
 !permissionSigned&&
 response==='Yes'&&
 !ended&&
  <button
                          type="button"
                          className="button attendance-permission-button"
                          onClick={()=>
                            setPermissionYouthId(
                              Number(member.id)
                            )
                          }
                        >
                          Give Permission
                        </button>
                      }
                    </div>
                  </div>
                );
              })}
            </div>
          }

          {error&&
            <p className="error">
              {error}
            </p>
          }
        </section>
      }

      {attendanceModalOpen&&
        <EventAttendanceManagerModal
          eventId={eventId}
          ended={ended}
          onDone={async()=>{
            setAttendanceModalOpen(false);
            await load();
          }}
          onCancel={()=>
            setAttendanceModalOpen(false)
          }
        />
      }

      {permissionsModalOpen&&
        <EventPermissionsManagerModal
          eventId={eventId}
          onDone={()=>
            setPermissionsModalOpen(false)
          }
          onCancel={()=>
            setPermissionsModalOpen(false)
          }
        />
      }

      {permissionYouthId!=null&&
        <EventPermissionModal
          eventId={eventId}
          youth={
            familyMembers.find(
              member=>
                Number(member.id)===
                permissionYouthId
            )||{}
          }
          onDone={async()=>{
            setPermissionYouthId(null);
            await load();
          }}
          onCancel={()=>
            setPermissionYouthId(null)
          }
        />
      }
    </>
  );
}

function CalendarEvent({
  id,
  me,
  viewAsActive,
  viewAsRole,
  edit
}:{
  id:string,
  me:any,
  viewAsActive?:boolean,
  viewAsRole?:string,
  edit?:boolean
}){
  const [d,setD]=useState<any>();
  const nav=useNavigate();

  const canEdit=
    !!me?.isAdministrator||
    !!me?.permissions?.includes('EVT');

  const load=async()=>{
    try{
      setD(
        await api(
          '/events/'+id
        )
      );
    }catch{
      setD({
        event:null
      });
    }
  };

  useEffect(()=>{
    load();
  },[id]);

  if(!d)
    return (
      <Page>
        <Loading/>
      </Page>
    );

  if(!d.event)
    return (
      <Page title="Event">
        <p className="error">
          Event not found.
        </p>
      </Page>
    );

  const e=d.event;

  const formatDate=(value:string)=>{
    return new Date(value)
      .toLocaleDateString(
        'en-US',
        {
          month:'numeric',
          day:'numeric',
          year:'numeric'
        }
      );
  };

  const formatTime=(value:string)=>{
    return new Date(value)
      .toLocaleTimeString(
        'en-US',
        {
          hour:'numeric',
          minute:'2-digit'
        }
      );
  };

  const when=
    Number(e.all_day)?
      (
        formatDate(e.start_at)===
        formatDate(e.end_at)?
          formatDate(e.start_at):
          `${formatDate(e.start_at)} – `+
          `${formatDate(e.end_at)}`
      ):
      (
        formatDate(e.start_at)===
        formatDate(e.end_at)?
          `${formatDate(e.start_at)}, `+
          `${formatTime(e.start_at)} – `+
          `${formatTime(e.end_at)}`:
          `${formatDate(e.start_at)}, `+
          `${formatTime(e.start_at)} – `+
          `${formatDate(e.end_at)}, `+
          `${formatTime(e.end_at)}`
      );

  if(edit&&canEdit){
    return (
      <Page
        title="Edit Event"
      >
        <div className="event-editor-page">
          <EventForm
            me={me}
            initialEvent={e}
            onSaved={()=>{
              nav(
                '/calendar/'+id
              );
            }}
            onCancel={()=>{
              nav(
                '/calendar/'+id
              );
            }}
          />
        </div>
      </Page>
    );
  }

  return (
    <Page
      title={e.title}
actions={
  <div className="event-page-close-actions">
    <button
      type="button"
      className="button secondary page-close-button"
      onClick={()=>{
        nav('/calendar');
      }}
    >
      <span className="page-close-glyph">×</span>
    </button>
  </div>
}
    >

{canEdit&&
  <div className="event-page-edit-actions">
    <button
      type="button"
      className="button"
      onClick={()=>{
        nav(
          '/calendar/'+id+'/edit'
        );
      }}
    >
      Edit Event
    </button>

    <button
      type="button"
      className="button secondary"
      onClick={async()=>{
        if(!confirm(
          'Delete this event? Any photos associated with this event will also be permanently deleted from the site and storage. This cannot be undone.'
        ))
          return;

        try{
          await api(
            '/admin/events/'+id,
            {
              method:'DELETE'
            }
          );

          nav('/calendar');
        }catch(err:any){
          alert(
            err?.message||
            'Unable to delete event.'
          );
        }
      }}
    >
      Delete Event
    </button>
  </div>
}
      
      <article className="event-details card">

        <div className="event-detail-type">
          {e.event_type||'Other'}
        </div>

        <dl>
          <dt>When</dt>
          <dd>{when}</dd>

          {e.location_name&&
            <>
              <dt>Location</dt>
              <dd>
                <strong>
                  {e.location_name}
                </strong>

                {e.location_address&&
                  <>
                    <br/>
                    {e.location_address}
                  </>
                }
              </dd>
            </>
          }

          {e.departure_arrival_location_name&&
            <>
              <dt>
                Departure / Arrival Location
              </dt>
              <dd>
                <strong>
                  {
                    e
                      .departure_arrival_location_name
                  }
                </strong>

                {e
                  .departure_arrival_location_address&&
                  <>
                    <br/>
                    {
                      e
                        .departure_arrival_location_address
                    }
                  </>
                }
              </dd>
            </>
          }

          {e.dress_code&&
            <>
              <dt>Dress Code</dt>
              <dd>{e.dress_code}</dd>
            </>
          }

          {e.estimated_cost!==''&&
            e.estimated_cost!=null&&
            <>
              <dt>Estimated Cost</dt>
              <dd>
                ${
                  Number(e.estimated_cost)
                    .toFixed(2)
                }
              </dd>
            </>
          }

          {e.service_hours!=null&&
            <>
              <dt>Service Hours</dt>
              <dd>{e.service_hours}</dd>
            </>
          }

          {e.camping_nights!=null&&
            <>
              <dt>Camping Nights</dt>
              <dd>{e.camping_nights}</dd>
            </>
          }

          {e.hiking_miles!=null&&
            <>
              <dt>Hiking Miles</dt>
              <dd>{e.hiking_miles}</dd>
            </>
          }

          {(e.leader_1_name||
            e.leader_2_name)&&
            <>
              <dt>Leaders</dt>
              <dd>
                {e.leader_1_name||''}

                {e.leader_1_name&&
                  e.leader_2_name&&
                  <br/>
                }

                {e.leader_2_name||''}
              </dd>
            </>
          }

{e.description&&
  <>
    <dt>Description</dt>
    <dd className="event-description">
      {e.description}
    </dd>
  </>
}
        </dl>
      </article>
      <EventAttendancePanel
        eventId={Number(id)}
        event={e}
        me={me}
        viewAsActive={viewAsActive}
        viewAsRole={viewAsRole}
      />
    </Page>
  );
}

function PlaceSearch({
  label,
  value,
  address,
  onChange,
  optional
}:{
  label:string,
  value:string,
  address:string,
  onChange:(name:string,address:string)=>void,
  optional?:boolean
}){
const [query,setQuery]=useState(value||'');
const [results,setResults]=useState<any[]>([]);
const [open,setOpen]=useState(false);
const [loading,setLoading]=useState(false);
const [focused,setFocused]=useState(false);
const skipSearchRef=useRef(false);

useEffect(()=>{
  setQuery(value||'');
},[value]);

useEffect(()=>{
  if(!focused)
    return;

  if(skipSearchRef.current){
    skipSearchRef.current=false;
    return;
  }

  const text=query.trim();

  if(text.length<3){
    setResults([]);
    setOpen(false);
    return;
  }

  const timer=setTimeout(async()=>{
    setLoading(true);

    try{
      const r=await api(
        '/admin/event-location-search?q='+
        encodeURIComponent(text)
      );

      setResults(r.results||[]);
      setOpen(true);
    }catch(err:any){
      setResults([]);

      console.error(
        'Event location search failed:',
        err
      );
    }finally{
      setLoading(false);
    }
  },1000);

  return()=>{
    clearTimeout(timer);
  };
},[query,focused]);

  const manual=()=>{
    setOpen(false);
    onChange(query,'');
  };

  return <div className="place-search">

    <label>
      {label}
      {optional&&
        <span className="event-optional">
          Optional
        </span>
      }

      <input
        value={query}
        placeholder={
          optional?
            'Search for a place or address':
            'Search for a place or address'
        }
        onFocus={()=>{
          setFocused(true);
        
          if(results.length)
            setOpen(true);
        }}
        onBlur={()=>{
          setFocused(false);
        
          setTimeout(()=>{
            setOpen(false);
          },150);
        }}
        onChange={e=>{
          setQuery(e.target.value);

          if(!e.target.value)
            onChange('','');
        }}
      />
    </label>

    {address&&
      <div className="place-selected-address">
        {address}
      </div>
    }

    {open&&
      <div className="place-results">

        <button
          type="button"
          className="place-result place-manual"
          onMouseDown={e=>{
            e.preventDefault();
            manual();
          }}
        >
          <strong>
            Use “{query}”
          </strong>
          <span>Manual entry</span>
        </button>

        {results.map((x:any,i:number)=>
          <button
            type="button"
            className="place-result"
            key={
              x.place_id||
              i
            }
onMouseDown={e=>{
  e.preventDefault();

  skipSearchRef.current=true;

  setQuery(x.name||'');
  setOpen(false);

  onChange(
    x.name||'',
    x.address||''
  );
}}
          >
            <strong>
              {x.name}
            </strong>

            {x.address&&
              <span>
                {x.address}
              </span>
            }
          </button>
        )}

        {loading&&
          <div className="place-loading">
            Searching…
          </div>
        }
      </div>
    }
  </div>;
}

function EventForm({
  me,
  initialEvent,
  onSaved,
  onCancel
}:{
  me:any,
  initialEvent?:any,
  onSaved:()=>void,
  onCancel:()=>void
}){
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [leaders,setLeaders]=useState<any[]>([]);

  const isEdit=
    initialEvent!=null;

  const [form,setForm]=useState<any>({
    title:'',
    event_type:'',
    location_name:'',
    location_address:'',
    departure_arrival_location_name:'',
    departure_arrival_location_address:'',
    start_date:'',
    start_time:'',
    start_ampm:'p.m.',
    end_date:'',
    end_time:'',
    end_ampm:'p.m.',
    all_day:false,
    dress_code:'',
    estimated_cost:'',
    service_hours:'',
    camping_nights:'',
    hiking_miles:'',
    leader_1_id:'',
    leader_2_id:'',
    description:''
  });

  useEffect(()=>{
    api('/admin/event-options')
      .then((x:any)=>{
        setLeaders(x.leaders||[]);
      })
      .catch(()=>{});
  },[]);

  useEffect(()=>{
    if(!initialEvent)
      return;

    const parseDate=(value:any)=>{
      return value?
        String(value).slice(0,10):
        '';
    };

    const parseTime=(value:any)=>{
      if(!value)
        return {
          time:'',
          ampm:'p.m.'
        };

      const d=new Date(value);
      let hour=d.getHours();

      const ampm=
        hour>=12?
          'p.m.':
          'a.m.';

      hour=hour%12;

      if(hour===0)
        hour=12;

      return {
        time:
          `${hour}:${
            String(d.getMinutes())
              .padStart(2,'0')
          }`,
        ampm
      };
    };

    const start=
      parseTime(initialEvent.start_at);

    const end=
      parseTime(initialEvent.end_at);

    setForm({
      title:String(
        initialEvent.title||''
      ),
      event_type:String(
        initialEvent.event_type||'Other'
      ),
      location_name:String(
        initialEvent.location_name||''
      ),
      location_address:String(
        initialEvent.location_address||''
      ),
      departure_arrival_location_name:
        String(
          initialEvent
            .departure_arrival_location_name||''
        ),
      departure_arrival_location_address:
        String(
          initialEvent
            .departure_arrival_location_address||''
        ),
      start_date:
        parseDate(initialEvent.start_at),
      start_time:start.time,
      start_ampm:start.ampm,
      end_date:
        parseDate(initialEvent.end_at),
      end_time:end.time,
      end_ampm:end.ampm,
      all_day:
        Number(initialEvent.all_day)===1,
      dress_code:
        String(initialEvent.dress_code||''),
      estimated_cost:
        initialEvent.estimated_cost==null?
          '':
          String(initialEvent.estimated_cost),
      service_hours:
        initialEvent.service_hours==null?
          '':
          String(initialEvent.service_hours),
      camping_nights:
        initialEvent.camping_nights==null?
          '':
          String(initialEvent.camping_nights),
      hiking_miles:
        initialEvent.hiking_miles==null?
          '':
          String(initialEvent.hiking_miles),
      leader_1_id:
        initialEvent.leader_1_id==null?
          '':
          String(initialEvent.leader_1_id),
      leader_2_id:
        initialEvent.leader_2_id==null?
          '':
          String(initialEvent.leader_2_id),
      description:
        String(initialEvent.description||'')
    });
  },[initialEvent]);

  const set=(name:string,value:any)=>{
    setForm((x:any)=>({
      ...x,
      [name]:value
    }));
  };

  const formatTimeInput=(value:string)=>{
    const digits=
      String(value||'')
        .replace(/\D/g,'')
        .slice(0,4);

    if(digits.length<=2)
      return digits;

    return (
      digits.slice(0,-2)+
      ':'+
      digits.slice(-2)
    );
  };

  const validTime=(value:string)=>{
    return /^(1[0-2]|[1-9]):[0-5][0-9]$/
      .test(value);
  };

  const convertTime=(
    date:string,
    time:string,
    ampm:string
  )=>{
    let [hour,minute]=
      time.split(':').map(Number);

    if(ampm==='a.m.'){
      if(hour===12)
        hour=0;
    }else{
      if(hour!==12)
        hour+=12;
    }

    return `${date}T${
      String(hour).padStart(2,'0')
    }:${
      String(minute).padStart(2,'0')
    }:00`;
  };

  const save=async()=>{
    setError('');

    if(!form.title.trim()){
      setError(
        'Event Name is required.'
      );
      return;
    }

    if(!String(form.event_type||'').trim()){
      setError(
        'Event Type is required.'
      );
      return;
    }

    if(
      !form.start_date||
      !form.end_date
    ){
      setError(
        'Start and End are required.'
      );
      return;
    }

    if(
      !form.all_day&&
      (
        !form.start_time||
        !form.end_time
      )
    ){
      setError(
        'Start and End times are required.'
      );
      return;
    }

    if(
      !form.all_day&&
      (
        !validTime(form.start_time)||
        !validTime(form.end_time)
      )
    ){
      setError(
        'Times must be entered as h:mm or hh:mm.'
      );
      return;
    }

    if(form.all_day){
  if(
    form.end_date<
    form.start_date
  ){
    setError(
      'End date cannot be before Start date.'
    );
    return;
  }
}else{
  const start=
    new Date(
      convertTime(
        form.start_date,
        form.start_time,
        form.start_ampm
      )
    ).getTime();

  const end=
    new Date(
      convertTime(
        form.end_date,
        form.end_time,
        form.end_ampm
      )
    ).getTime();

  if(end<start){
    setError(
      'End cannot be before Start.'
    );
    return;
  }
}

    setSaving(true);

    try{
      const payload={
        title:form.title.trim(),
        description:
          form.description.trim(),
        event_type:
          form.event_type,

        location_name:
          form.location_name.trim(),
        location_address:
          form.location_address.trim(),

        departure_arrival_location_name:
          form
            .departure_arrival_location_name
            .trim(),

        departure_arrival_location_address:
          form
            .departure_arrival_location_address
            .trim(),

        start_at:
          form.all_day?
            `${form.start_date}T00:00:00`:
            convertTime(
              form.start_date,
              form.start_time,
              form.start_ampm
            ),

        end_at:
          form.all_day?
            `${form.end_date}T23:59:59`:
            convertTime(
              form.end_date,
              form.end_time,
              form.end_ampm
            ),

        all_day:
          form.all_day?1:0,

        dress_code:
          form.dress_code,

        estimated_cost:
          form.estimated_cost===''?
            '':
            Number(
              form.estimated_cost
            ).toFixed(2),

        service_hours:
          form.service_hours===''?
            null:
            Number(form.service_hours),

        camping_nights:
          form.camping_nights===''?
            null:
            Number(form.camping_nights),

        hiking_miles:
          form.hiking_miles===''?
            null:
            Number(form.hiking_miles),

        leader_1_id:
          form.leader_1_id||null,

        leader_2_id:
          form.leader_2_id||null
      };

      if(isEdit){
        await put(
          '/admin/events/'+
          initialEvent.id,
          payload
        );
      }else{
        await post(
          '/admin/events',
          payload
        );
      }

      onSaved();

    }catch(err:any){
      setError(
        err?.message||
        (
          isEdit?
            'Unable to update event.':
            'Unable to add event.'
        )
      );
    }finally{
      setSaving(false);
    }
  };

  const peopleOptions=leaders.map(
    (x:any)=>(
      <option
        key={x.id}
        value={x.id}
      >
        {x.last_name}, {x.first_name}
        {x.middle_name?
          ` ${x.middle_name}`:
          ''}
        {x.suffix?
          ` ${x.suffix}`:
          ''}
      </option>
    )
  );

  return <div className="event-form">

    {error&&
      <div className="error">
        {error}
      </div>
    }

    <label>
      Event Name
      <input
        value={form.title}
        onChange={e=>{
          set(
            'title',
            e.target.value
          );
        }}
        autoFocus={!isEdit}
      />
    </label>

<label>
  Event Type
  <select
    value={form.event_type}
    required
    onChange={e=>{
      set(
        'event_type',
        e.target.value
      );
    }}
  >
    <option value="" disabled>
      Select event type
    </option>
    <option value="Ceremony">
      Ceremony
    </option>
    <option value="Court of Honor">
      Court of Honor
    </option>
    <option value="Fundraiser">
      Fundraiser
    </option>
    <option value="Mass">
      Mass
    </option>
    <option value="Meeting">
      Meeting
    </option>
    <option value="Service">
      Service
    </option>
    <option value="Summer Camp">
      Summer Camp
    </option>
    <option value="Trip">
      Trip
    </option>
    <option value="Other">
      Other
    </option>
  </select>
</label>

    <PlaceSearch
      label="Location"
      value={form.location_name}
      address={form.location_address}
      onChange={(name,address)=>{
        set(
          'location_name',
          name
        );
        set(
          'location_address',
          address
        );
      }}
    />

<PlaceSearch
  label="Departure / Arrival Location"
  value={
    form
      .departure_arrival_location_name
  }
  address={
    form
      .departure_arrival_location_address
  }
  onChange={(name,address)=>{
    set(
      'departure_arrival_location_name',
      name
    );
    set(
      'departure_arrival_location_address',
      address
    );
  }}
/>

    <label className="checkbox-label">
      <input
        type="checkbox"
        checked={form.all_day}
        onChange={e=>{
          set(
            'all_day',
            e.target.checked
          );
        }}
      />
      All Day
    </label>

    <div className="event-form-row">
      <label>
        Start
        <input
          type="date"
          value={form.start_date}
          onChange={e=>{
            set(
              'start_date',
              e.target.value
            );
          }}
        />
      </label>

      {!form.all_day&&
        <label>
          Time
          <div className="event-time">
            <input
              type="text"
              inputMode="numeric"
              placeholder="5:00"
              maxLength={5}
              value={form.start_time}
              onChange={e=>{
                set(
                  'start_time',
                  formatTimeInput(
                    e.target.value
                  )
                );
              }}
            />

            <select
              value={form.start_ampm}
              onChange={e=>{
                set(
                  'start_ampm',
                  e.target.value
                );
              }}
            >
              <option>a.m.</option>
              <option>p.m.</option>
            </select>
          </div>
        </label>
      }
    </div>

    <div className="event-form-row">
      <label>
        End
        <input
          type="date"
          value={form.end_date}
          onChange={e=>{
            set(
              'end_date',
              e.target.value
            );
          }}
        />
      </label>

      {!form.all_day&&
        <label>
          Time
          <div className="event-time">
            <input
              type="text"
              inputMode="numeric"
              placeholder="9:00"
              maxLength={5}
              value={form.end_time}
              onChange={e=>{
                set(
                  'end_time',
                  formatTimeInput(
                    e.target.value
                  )
                );
              }}
            />

            <select
              value={form.end_ampm}
              onChange={e=>{
                set(
                  'end_ampm',
                  e.target.value
                );
              }}
            >
              <option>a.m.</option>
              <option>p.m.</option>
            </select>
          </div>
        </label>
      }
    </div>

    <label>
      Dress Code
      <select
        value={form.dress_code}
        onChange={e=>{
          set(
            'dress_code',
            e.target.value
          );
        }}
      >
        <option value=""></option>
        <option>Class A</option>
        <option>Class B</option>
        <option>Casual</option>
        <option>Other</option>
      </select>
    </label>

    <label>
      Estimated Cost
      <div className="event-money-input">
        <span>$</span>
        <input
          type="number"
          min="0"
          step="0.01"
          value={form.estimated_cost}
          onChange={e=>{
            set(
              'estimated_cost',
              e.target.value
            );
          }}
          onBlur={()=>{
            if(
              form.estimated_cost!==''
            ){
              set(
                'estimated_cost',
                Number(
                  form.estimated_cost
                ).toFixed(2)
              );
            }
          }}
        />
      </div>
    </label>

    <label>
      Service Hours
      <input
        type="number"
        min="0"
        step="0.1"
        value={form.service_hours}
        onChange={e=>{
          set(
            'service_hours',
            e.target.value
          );
        }}
      />
    </label>

    <label>
      Camping Nights
      <input
        type="number"
        min="0"
        step="1"
        value={form.camping_nights}
        onChange={e=>{
          set(
            'camping_nights',
            e.target.value
          );
        }}
      />
    </label>

    <label>
      Hiking Miles
      <input
        type="number"
        min="0"
        step="0.1"
        value={form.hiking_miles}
        onChange={e=>{
          set(
            'hiking_miles',
            e.target.value
          );
        }}
      />
    </label>

    <label>
      Leader 1
      <select
        value={form.leader_1_id}
        onChange={e=>{
          set(
            'leader_1_id',
            e.target.value
          );
        }}
      >
        <option value="">None</option>
        {peopleOptions}
      </select>
    </label>

    <label>
      Leader 2
      <select
        value={form.leader_2_id}
        onChange={e=>{
          set(
            'leader_2_id',
            e.target.value
          );
        }}
      >
        <option value="">None</option>
        {peopleOptions}
      </select>
    </label>

    <label>
      Description
      <textarea
        value={form.description}
        onChange={e=>{
          set(
            'description',
            e.target.value
          );
        }}
      />
    </label>

    <div className="event-form-actions">
      <button
        type="button"
        className="button secondary"
        onClick={onCancel}
        disabled={saving}
      >
        Cancel
      </button>

<button
  type="button"
  className="button primary"
  onClick={save}
  disabled={saving}
>
  {saving?
    'Saving…':
    isEdit?
      'Save Changes':
      'Add Event'
  }
</button>
    </div>
  </div>;
}

function PhotoViewer({
  photos,
  index,
  onClose
}:{
  photos:any[],
  index:number,
  onClose:()=>void
}){
  const [current,setCurrent]=useState(index);
  const [zoom,setZoom]=useState(1);

  useEffect(()=>{
    setCurrent(index);
    setZoom(1);
  },[index]);

  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){
        onClose();
      }else if(e.key==='ArrowLeft'&&current>0){
        setCurrent(x=>x-1);
        setZoom(1);
      }else if(
        e.key==='ArrowRight'&&
        current<photos.length-1
      ){
        setCurrent(x=>x+1);
        setZoom(1);
      }
    };

    window.addEventListener(
      'keydown',
      onKey
    );

    return ()=>window.removeEventListener(
      'keydown',
      onKey
    );
  },[
    current,
    photos.length,
    onClose
  ]);

  const photo=photos[current];

  if(!photo)
    return null;

  return <div
    className="photo-viewer"
    role="dialog"
    aria-modal="true"
    aria-label="Photo viewer"
    onMouseDown={e=>{
      if(e.target===e.currentTarget)
        onClose();
    }}
  >
    <div className="photo-viewer-stage">
      <img
        className="photo-viewer-image"
        src={'/files/'+photo.storage_key}
        alt={`Photo ${current+1}`}
        style={{
          transform:`scale(${zoom})`
        }}
        draggable={false}
      />
    </div>

    {current>0&&
      <button
        type="button"
        className={
          'photo-viewer-arrow '+
          'photo-viewer-prev'
        }
        aria-label="Previous photo"
        onClick={()=>{
          setCurrent(x=>x-1);
          setZoom(1);
        }}
      >
        ‹
      </button>
    }

    {current<photos.length-1&&
      <button
        type="button"
        className={
          'photo-viewer-arrow '+
          'photo-viewer-next'
        }
        aria-label="Next photo"
        onClick={()=>{
          setCurrent(x=>x+1);
          setZoom(1);
        }}
      >
        ›
      </button>
    }

    <div className="photo-viewer-controls">
      <button
        type="button"
        className="photo-viewer-control"
        aria-label="Zoom out"
        onClick={()=>
          setZoom(
            x=>Math.max(
              1,
              Number(
                (x-.25).toFixed(2)
              )
            )
          )
        }
      >
        −
      </button>

      <button
        type="button"
        className="photo-viewer-control"
        aria-label="Reset zoom"
        onClick={()=>
          setZoom(1)
        }
      >
        {Math.round(zoom*100)}%
      </button>

      <button
        type="button"
        className="photo-viewer-control"
        aria-label="Zoom in"
        onClick={()=>
          setZoom(
            x=>Math.min(
              4,
              Number(
                (x+.25).toFixed(2)
              )
            )
          )
        }
      >
        +
      </button>
    </div>

    <button
      type="button"
      className="photo-viewer-close"
      aria-label="Close photo viewer"
      onClick={onClose}
    >
      ×
    </button>
  </div>;
}

function AddPhotoModal({
  eventId,
  onSaved,
  onCancel
}:{
  eventId:string,
  onSaved:()=>void,
  onCancel:()=>void
}){
  const [files,setFiles]=
    useState<File[]>([]);

  const [saving,setSaving]=
    useState(false);

  const [error,setError]=
    useState('');

  const save=async()=>{
    setError('');

    if(!files.length){
      setError('Choose at least one photo.');
      return;
    }

    setSaving(true);

    try{
      const form=new FormData();

      form.append(
        'eventId',
        eventId
      );

      for(const file of files){
        form.append(
          'file',
          file
        );
      }

      const r=await fetch(
        '/api/admin/photos',
        {
          method:'POST',
          body:form,
          credentials:'include'
        }
      );

      const data=await r.json();

      if(!r.ok)
        throw new Error(
          data?.error||
          'Unable to add the photos.'
        );

      onSaved();
    }catch(e:any){
      setError(
        e?.message||
        'Unable to add the photos.'
      );
    }finally{
      setSaving(false);
    }
  };

  return <div
    className="modal-backdrop"
    onMouseDown={e=>{
      if(e.target===e.currentTarget)
        onCancel();
    }}
  >
    <div
      className="modal-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-photos-title"
    >
      <div className="modal-header">
        <h2 id="add-photos-title">
          Add Photos
        </h2>

        <button
          type="button"
          className="modal-close"
          aria-label="Close"
          onClick={onCancel}
          disabled={saving}
        >
          ×
        </button>
      </div>

      {error&&
        <div className="error">
          {error}
        </div>
      }

      <div className="form">
        <label>
          Photos
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={e=>
              setFiles(
                Array.from(
                  e.target.files||[]
                )
              )
            }
            disabled={saving}
          />
        </label>

        {files.length>0&&
          <p className="muted">
            {files.length} photo{
              files.length===1?
                '':
                's'
            } selected.
          </p>
        }

        <div className="button-row">
          <button
            type="button"
            className="primary"
            onClick={save}
            disabled={
              saving||
              !files.length
            }
          >
            {saving?
              'Adding…':
              'Add Photos'}
          </button>

          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  </div>;
}

const zipU16=(value:number)=>{
  const b=new Uint8Array(2);
  const v=new DataView(
    b.buffer
  );

  v.setUint16(
    0,
    value,
    true
  );

  return b;
};

const zipU32=(value:number)=>{
  const b=new Uint8Array(4);
  const v=new DataView(
    b.buffer
  );

  v.setUint32(
    0,
    value>>>0,
    true
  );

  return b;
};

const zipConcat=(parts:Uint8Array[])=>{
  const total=parts.reduce(
    (sum,x)=>sum+x.length,
    0
  );

  const out=
    new Uint8Array(total);

  let offset=0;

  for(const part of parts){
    out.set(part,offset);
    offset+=part.length;
  }

  return out;
};

const crc32Table=(()=>{
  const table=
    new Uint32Array(256);

  for(let n=0;n<256;n++){
    let c=n;

    for(let k=0;k<8;k++)
      c=(c&1)?
        0xedb88320^(c>>>1):
        c>>>1;

    table[n]=c>>>0;
  }

  return table;
})();

const crc32=(data:Uint8Array)=>{
  let c=0xffffffff;

  for(const byte of data)
    c=
      crc32Table[
        (c^byte)&0xff
      ]^
      (c>>>8);

  return (
    c^
    0xffffffff
  )>>>0;
};

const zipDosTime=()=>{
  const d=new Date();

  return {
    time:
      (d.getHours()<<11)|
      (d.getMinutes()<<5)|
      Math.floor(
        d.getSeconds()/2
      ),

    date:
      ((d.getFullYear()-1980)<<9)|
      ((d.getMonth()+1)<<5)|
      d.getDate()
  };
};

const safeZipName=(value:string)=>
  String(value||'Photo')
    .replace(
      /[\\/:*?"<>|]+/g,
      '_'
    )
    .trim()||
    'Photo';

async function downloadPhotosZip(
  event:any,
  photos:any[]
){
  const encoder=
    new TextEncoder();

  const files:{
    name:string,
    data:Uint8Array,
    crc:number,
    time:number,
    date:number
  }[]=[];

  const stamp=zipDosTime();

  for(
    let i=0;
    i<photos.length;
    i++
  ){
    const p=photos[i];

    const response=
      await fetch(
        '/files/'+p.storage_key,
        {credentials:'include'}
      );

    if(!response.ok)
      throw new Error(
        'Unable to download one of the photos.'
      );

    const data=
      new Uint8Array(
        await response.arrayBuffer()
      );

    const rawName=
      String(
        p.storage_key
      )
        .split('/')
        .pop()||
      `photo-${i+1}.jpg`;

    files.push({
      name:
        `${String(i+1).padStart(3,'0')}-`+
        safeZipName(rawName),

      data,

      crc:
        crc32(data),

      time:
        stamp.time,

      date:
        stamp.date
    });
  }

  const chunks:Uint8Array[]=[];
  const central:Uint8Array[]=[];
  let offset=0;

  for(const file of files){
    const name=
      encoder.encode(file.name);

    const local=zipConcat([
      zipU32(0x04034b50),
      zipU16(20),
      zipU16(0x800),
      zipU16(0),
      zipU16(file.time),
      zipU16(file.date),
      zipU32(file.crc),
      zipU32(file.data.length),
      zipU32(file.data.length),
      zipU16(name.length),
      zipU16(0),
      name,
      file.data
    ]);

    chunks.push(local);

    central.push(
      zipConcat([
        zipU32(0x02014b50),
        zipU16(20),
        zipU16(20),
        zipU16(0x800),
        zipU16(0),
        zipU16(file.time),
        zipU16(file.date),
        zipU32(file.crc),
        zipU32(file.data.length),
        zipU32(file.data.length),
        zipU16(name.length),
        zipU16(0),
        zipU16(0),
        zipU16(0),
        zipU16(0),
        zipU32(0),
        zipU32(offset),
        name
      ])
    );

    offset+=local.length;
  }

  const centralData=
    zipConcat(central);

  const end=zipConcat([
    zipU32(0x06054b50),
    zipU16(0),
    zipU16(0),
    zipU16(files.length),
    zipU16(files.length),
    zipU32(centralData.length),
    zipU32(offset),
    zipU16(0)
  ]);

  const zipData=zipConcat([
    ...chunks,
    ...central,
    end
  ]);
  
  const zipBuffer=new ArrayBuffer(
    zipData.byteLength
  );
  
  new Uint8Array(zipBuffer).set(
    zipData
  );
  
  const blob=new Blob(
    [zipBuffer],
    {
      type:'application/zip'
    }
  );

  const url=
    URL.createObjectURL(blob);

  const a=
    document.createElement('a');

  a.href=url;

  a.download=
    `${String(event.start_at).slice(0,10)} `+
    `${safeZipName(event.title)}.zip`;

  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}

function PhotoAlbum({
  id,
  me
}:{
  id:string,
  me:any
}){
  const [d,setD]=
    useState<any>();

  const [showAdd,setShowAdd]=
    useState(false);

  const [selectMode,setSelectMode]=
    useState(false);

  const [selectedIds,setSelectedIds]=
    useState<number[]>([]);

  const [viewerIndex,setViewerIndex]=
    useState<number|null>(null);

  const [message,setMessage]=
    useState('');

  const [busy,setBusy]=
    useState(false);

  const nav=useNavigate();
  
  const isAdmin=
    !!me?.isAdministrator;

  const canManage=
    isAdmin||
    !!me?.permissions?.includes(
      'PHOTO'
    );

  const load=async()=>{
    try{
      setD(
        await api('/photos/'+id)
      );
    }catch(e:any){
      setD({
        error:
          e?.message||
          'Unable to load Photos.'
      });
    }
  };

  useEffect(()=>{
    load();
    setSelectMode(false);
    setSelectedIds([]);
    setViewerIndex(null);
  },[id]);

  const photos=
    d?.photos||[];

  const allSelected=
    photos.length>0&&
    selectedIds.length===
      photos.length;

  const selectedPhotos=
    photos.filter(
      (x:any)=>
        selectedIds.includes(
          Number(x.id)
        )
    );

  const toggleSelected=(
    photoId:number
  )=>{
    setSelectedIds(
      current=>
        current.includes(photoId)?
          current.filter(
            x=>x!==photoId
          ):
          [...current,photoId]
    );
  };

  const toggleSelectMode=()=>{
    setSelectMode(
      current=>!current
    );

    setSelectedIds([]);
  };

  const selectAll=()=>{
    setSelectedIds(
      photos.map(
        (x:any)=>
          Number(x.id)
      )
    );
  };

  const runDownload=async()=>{
    if(!photos.length||busy)
      return;

    const downloadThese=
      selectMode?
        selectedPhotos:
        photos;

    if(!downloadThese.length)
      return;

    setMessage('');
    setBusy(true);

    try{
      await downloadPhotosZip(
        d.event,
        downloadThese
      );
    }catch(e:any){
      setMessage(
        e?.message||
        'Unable to download the photos.'
      );
    }finally{
      setBusy(false);
    }
  };

  const deleteSelected=async()=>{
    if(
      !canManage||
      !selectedIds.length||
      busy||
      (!isAdmin&&selectedIds.length>1)
    )
      return;

    const confirmed=
      window.confirm(
        `Delete ${selectedIds.length} selected photo${
          selectedIds.length===1?
            '':
            's'
        }? This cannot be undone.`
      );

    if(!confirmed)
      return;

    setMessage('');
    setBusy(true);

    try{
      await post(
        '/admin/photos/delete',
        {
          event_id:Number(id),
          photo_ids:selectedIds
        }
      );

      setSelectedIds([]);
      await load();
    }catch(e:any){
      setMessage(
        e?.message||
        'Unable to delete the selected photos.'
      );
    }finally{
      setBusy(false);
    }
  };

  const setCover=async()=>{
    if(
      !isAdmin||
      selectedIds.length!==1||
      busy
    )
      return;

    setMessage('');
    setBusy(true);

    try{
      await put(
        '/admin/photo-albums/'+
        id+
        '/cover',
        {
          photo_id:
            selectedIds[0]
        }
      );

      setSelectedIds([]);
      await load();
    }catch(e:any){
      setMessage(
        e?.message||
        'Unable to set the cover photo.'
      );
    }finally{
      setBusy(false);
    }
  };

  if(!d)
    return <Page title="">
      <Loading/>
    </Page>;

  if(d.error)
    return <Page title="Photos">
      <p className="error">
        {d.error}
      </p>
    </Page>;

  return <Page
    title={d.event.title}
actions={
  <div className="photo-album-page-actions mobile-top-right-actions">
    <button
      type="button"
      className="button secondary page-close-button"
      onClick={()=>{
        nav('/photos');
      }}
    >
      <span className="page-close-glyph">×</span>
    </button>
  </div>
}
  >
    <div className="photo-page-actions">
      {canManage&&
        <button
          type="button"
          className="button"
          onClick={()=>
            setShowAdd(true)
          }
        >
          Add Photos
        </button>
      }

      <button
        type="button"
        className="button"
        onClick={
          toggleSelectMode
        }
      >
        {selectMode?
          'Done':
          'Select'}
      </button>

      {selectMode&&
        <button
          type="button"
          className="button"
          onClick={selectAll}
          disabled={
            allSelected||
            !photos.length
          }
        >
          Select All
        </button>
      }

      <button
        type="button"
        className="button"
        onClick={runDownload}
        disabled={
          (selectMode&&
            !selectedIds.length)||
          busy||
          !photos.length
        }
      >
        {busy?
          'Working…':
          'Download'}
      </button>

      {canManage&&
        selectMode&&
        <button
          type="button"
          className="button"
          onClick={
            deleteSelected
          }
          disabled={
            !selectedIds.length||
            busy||
            (!isAdmin&&selectedIds.length>1)
          }
        >
          Delete
        </button>
      }

      {isAdmin&&
        selectMode&&
        <button
          type="button"
          className="button"
          onClick={setCover}
          disabled={
            selectedIds.length!==1||
            busy
          }
        >
          Set Cover Photo
        </button>
      }

      {isAdmin&&
        <button
          type="button"
          className="button"
          onClick={async()=>{
            const confirmed=
              window.confirm(
                'Remove this event from Photos? All photos for this event will also be permanently deleted from the site and storage. The Calendar event will not be deleted. This cannot be undone.'
              );

            if(!confirmed)
              return;

            setMessage('');
            setBusy(true);

            try{
              await api(
                '/admin/photo-albums/'+
                id,
                {
                  method:'DELETE'
                }
              );

              window.location.href='/photos';
            }catch(e:any){
              setMessage(
                e?.message||
                'Unable to remove the event from Photos.'
              );

              setBusy(false);
            }
          }}
          disabled={busy}
        >
          Remove from Photos
        </button>
      }
    </div>

    {message&&
      <div className="error">
        {message}
      </div>
    }

    {!photos.length?
      <p className="muted">
        No photos.
      </p>:

      <div className="photo-event-grid">
        {photos.map(
          (x:any,i:number)=>
            <figure
              className="photo-item"
              key={x.id}
            >
              <button
                type="button"
                className="photo-image-button"
                onClick={()=>{
                  if(selectMode){
                    toggleSelected(
                      Number(x.id)
                    );
                  }else{
                    setViewerIndex(i);
                  }
                }}
                aria-label={
                  `View photo ${i+1}`
                }
              >
                <img
                  src={
                    '/files/'+
                    x.storage_key
                  }
                  alt={`Photo ${i+1} from ${d.event.title}`}
                  className="photo-grid-image"
                />
              </button>

              {selectMode&&
                <label
                  className="photo-select-control"
                >
                  <input
                    type="checkbox"
                    checked={
                      selectedIds.includes(
                        Number(x.id)
                      )
                    }
                    onChange={()=>
                      toggleSelected(
                        Number(x.id)
                      )
                    }
                    aria-label={
                      `Select photo ${i+1}`
                    }
                  />
                </label>
              }
            </figure>
        )}
      </div>
    }

    {showAdd&&
      <AddPhotoModal
        eventId={id}
        onSaved={async()=>{
          setShowAdd(false);
          await load();
        }}
        onCancel={()=>
          setShowAdd(false)
        }
      />
    }

    {viewerIndex!==null&&
      <PhotoViewer
        photos={photos}
        index={viewerIndex}
        onClose={()=>
          setViewerIndex(null)
        }
      />
    }
  </Page>;
}

function AddPhotoEventModal({
  events,
  onSaved,
  onCancel
}:{
  events:any[],
  onSaved:()=>void,
  onCancel:()=>void
}){
  const eventTypes=[
    'Ceremony',
    'Court of Honor',
    'Fundraiser',
    'Mass',
    'Meeting',
    'Service',
    'Summer Camp',
    'Trip',
    'Other'
  ];

  const [
    selectedTypes,
    setSelectedTypes
  ]=useState<string[]>(
    eventTypes
  );

  const [eventId,setEventId]=
    useState(
      events.length?
        String(events[0].id):
        ''
    );

  const [
    filterOpen,
    setFilterOpen
  ]=useState(false);

  const [saving,setSaving]=
    useState(false);

  const [error,setError]=
    useState('');

  const visibleEvents=
    events.filter(
      (e:any)=>
        selectedTypes.includes(
          String(
            e.event_type||
            'Other'
          )
        )
    );

  useEffect(()=>{
    if(
      !visibleEvents.some(
        (e:any)=>
          String(e.id)===eventId
      )
    ){
      setEventId(
        visibleEvents.length?
          String(
            visibleEvents[0].id
          ):
          ''
      );
    }
  },[
    selectedTypes.join('|'),
    events
      .map((x:any)=>x.id)
      .join('|')
  ]);

  const toggleType=(
    type:string
  )=>{
    setSelectedTypes(
      current=>
        current.includes(type)?
          current.filter(
            x=>x!==type
          ):
          [...current,type]
    );
  };

  const save=async()=>{
    setError('');

    if(!eventId){
      setError(
        'Select an event.'
      );
      return;
    }

    setSaving(true);

    try{
      await post(
        '/admin/photo-albums',
        {
          event_id:
            Number(eventId)
        }
      );

      onSaved();
    }catch(e:any){
      setError(
        e?.message||
        'Unable to add the event.'
      );
    }finally{
      setSaving(false);
    }
  };

  return <div
    className="modal-backdrop"
    onMouseDown={e=>{
      if(e.target===e.currentTarget)
        onCancel();
    }}
  >
    <div
      className={
        'modal-card '+
        'copy-event-modal'
      }
      role="dialog"
      aria-modal="true"
      aria-labelledby={
        'add-photo-event-title'
      }
    >
      <div className="modal-header">
        <h2 id="add-photo-event-title">
          Add New Event
        </h2>

        <button
          type="button"
          className="modal-close"
          aria-label="Close"
          onClick={onCancel}
        >
          ×
        </button>
      </div>

      {error&&
        <div className="error">
          {error}
        </div>
      }

      {!events.length?
        <p className="muted">
          There are no past or current events available to add.
        </p>:

        <div className="form">
          <label>
            Event
            <select
              value={eventId}
              onChange={e=>
                setEventId(
                  e.target.value
                )
              }
            >
              {visibleEvents.map(
                (e:any)=>
                  <option
                    key={e.id}
                    value={e.id}
                  >
                    {String(
                      e.start_at
                    ).slice(0,10)}
                    {' ('}
                    {e.title}
                    {')'}
                  </option>
              )}
            </select>
          </label>

          <div className="photo-filter-field">
            <span className="photo-filter-label">
              Event Types
            </span>

            <div className="photo-filter-dropdown">
              <button
                type="button"
                className="photo-filter-trigger"
                aria-expanded={
                  filterOpen
                }
                onClick={()=>
                  setFilterOpen(
                    x=>!x
                  )
                }
              >
                {selectedTypes.length}
                {' selected'}
              </button>

              {filterOpen&&
                <div className="photo-filter-menu">
                  {eventTypes.map(
                    type=>
                      <label
                        key={type}
                        className={
                          'photo-filter-option'
                        }
                      >
                        <input
                          type="checkbox"
                          checked={
                            selectedTypes.includes(
                              type
                            )
                          }
                          onChange={()=>
                            toggleType(type)
                          }
                        />

                        <span>
                          {type}
                        </span>
                      </label>
                  )}
                </div>
              }
            </div>
          </div>

          {!visibleEvents.length&&
            <p className="muted">
              No events match the selected event types.
            </p>
          }

          <div className="button-row">
            <button
              type="button"
              className="primary"
              onClick={save}
              disabled={
                saving||
                !eventId
              }
            >
              {saving?
                'Adding…':
                'Add Event'}
            </button>

            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </div>
      }
    </div>
  </div>;
}

function Photos({
  me
}:{
  me:any
}){
  const [a,setA]=
    useState<any[]>([]);

  const [loaded,setLoaded]=
    useState(false);

  const [
    showAddEvent,
    setShowAddEvent
  ]=useState(false);

  const [
    eventOptions,
    setEventOptions
  ]=useState<any[]>([]);

  const [
    loadingOptions,
    setLoadingOptions
  ]=useState(false);

  const [error,setError]=
    useState('');

  const [
    storageBytes,
    setStorageBytes
  ]=useState<number|null>(null);

  const [
    storageError,
    setStorageError
  ]=useState('');
  
  const canManage=
    !!me?.isAdministrator||
    !!me?.permissions?.includes(
      'PHOTO'
    );

  const load=async()=>{
    try{
      setLoaded(false);
      setError('');

      const x=
        await api('/photos');

      setA(
        x.albums||[]
      );

      setLoaded(true);
    }catch(e:any){
      setError(
        e?.message||
        'Unable to load Photos.'
      );
    }
  };

  useEffect(()=>{
    load();
  },[]);

    useEffect(()=>{
    if(!me?.isAdministrator){
      setStorageBytes(null);
      setStorageError('');
      return;
    }

    api('/admin/r2-storage')
      .then(x=>{
        setStorageBytes(
          Number(x.usedBytes)||0
        );
        setStorageError('');
      })
      .catch((e:any)=>{
        setStorageError(
          e?.message||
          'Unable to load storage usage.'
        );
      });
  },[
    me?.isAdministrator
  ]);

  const openAddEvent=
    async()=>{
      setLoadingOptions(true);

      try{
        const x=
          await api(
            '/admin/photo-events'
          );

        setEventOptions(
          x.events||[]
        );

        setShowAddEvent(true);
      }catch(e:any){
        setError(
          e?.message||
          'Unable to load available events.'
        );
      }finally{
        setLoadingOptions(false);
      }
    };

  const eventTypeClass=(
    type:string
  )=>
    'calendar-event-'+
    String(
      type||'Other'
    )
      .toLowerCase()
      .replace(
        /[^a-z0-9]+/g,
        '-'
      );

const maxStorageBytes=
  10*1000*1000*1000;

const storagePercent=
  storageBytes===null?
    0:
    Math.min(
      100,
      (storageBytes/
        maxStorageBytes)*100
    );

const formatStorage=(bytes:number)=>{
  if(bytes<1000)
    return `${bytes.toFixed(2)} B`;

  if(bytes<1000*1000)
    return `${(
      bytes/1000
    ).toFixed(2)} KB`;

  if(bytes<1000*1000*1000)
    return `${(
      bytes/(1000*1000)
    ).toFixed(2)} MB`;

  return `${(
    bytes/(1000*1000*1000)
  ).toFixed(2)} GB`;
};

const formatStoragePercent=(
  bytes:number
)=>{
  const rawPercent=Math.min(
    100,
    (bytes/maxStorageBytes)*100
  );

  if(
    rawPercent===0||
    rawPercent===100
  ){
    return `${rawPercent}%`;
  }

  if(
    rawPercent<1||
    rawPercent>99
  ){
    return `${rawPercent.toFixed(1)}%`;
  }

  return `${Math.round(rawPercent)}%`;
};

  const storageFillClass=
    storageBytes!==null&&
    storageBytes>=9*1000*1000*1000?
      'red':
    storageBytes!==null&&
    storageBytes>=6*1000*1000*1000?
      'yellow':
      'blue';
  
  return <Page
    title="Photos"
    actions={
      <div className="photos-page-head-actions">

        {me?.isAdministrator&&
          <div className="storage-usage">
<div className="storage-usage-label">
  <span>
    {storageError?
      'Unavailable':
      storageBytes===null?
        'Loading…':
        `${formatStorage(
          storageBytes
        )} (${formatStoragePercent(
          storageBytes
        )})`}
  </span>

  <span>10 GB</span>
</div>

            <div
              className="storage-usage-bar"
              role="progressbar"
              aria-label="R2 storage used"
              aria-valuemin={0}
              aria-valuemax={10}
              aria-valuenow={
                storageBytes===null?
                  0:
                  Math.min(
                    10,
                    storageBytes/
                    (1024*1024*1024)
                  )
              }
            >
              <div
                className={
                  'storage-usage-fill '+
                  storageFillClass
                }
                style={{
                  width:
                    `${storagePercent}%`
                }}
              />
            </div>
          </div>
        }

        {canManage&&
          <button
            type="button"
            className="button"
            onClick={openAddEvent}
            disabled={loadingOptions}
          >
            {loadingOptions?
              'Loading…':
              'Add New Event'}
          </button>
        }

      </div>
    }
  >
    {error&&
      <div className="error">
        {error}
      </div>
    }

    {loaded&&(
      a.length?
        <div className="photo-album-grid">
          {a.map(
          (x:any)=>
            <Link
              className={
                'photo-album-card card'
              }
              key={x.id}
              to={
                '/photos/'+x.event_id
              }
            >
              {x.cover_storage_key?
                <img
                  className="photo-album-cover"
                  src={
                    '/files/'+
                    x.cover_storage_key
                  }
                  alt=""
                />:

                <div className={
                  'photo-album-placeholder'
                }>
                  No photos
                </div>
              }

              <div className="photo-album-date">
                {new Date(
                  x.start_at
                ).toLocaleDateString(
                  'en-US',
                  {
                    month:'numeric',
                    day:'numeric',
                    year:'numeric'
                  }
                )}
              </div>

              <div
                className={
                  'photo-album-title '+
                  eventTypeClass(
                    x.event_type
                  )
                }
              >
                {x.title}
              </div>
            </Link>
          )}
        </div>:
        <p className="muted">
          No photos.
        </p>
    )}

    {showAddEvent&&
      <AddPhotoEventModal
        events={eventOptions}
        onSaved={async()=>{
          setShowAddEvent(false);
          await load();
        }}
        onCancel={()=>
          setShowAddEvent(false)
        }
      />
    }
  </Page>;
}

function Leadership({
  me,
  editMode
}:{
  me:any,
  editMode:boolean
}){
  const [d,setD]=useState<any>();
  const [editing,setEditing]=useState(false);
  const [
    leadershipPositionModal,
    setLeadershipPositionModal
  ]=useState(false);
  
  const [
    leadershipPositionToAdd,
    setLeadershipPositionToAdd
  ]=useState('');
  
  const [
    draggedYouthPosition,
    setDraggedYouthPosition
  ]=useState<number|null>(null);
  
  const [
    savingLeadershipLayout,
    setSavingLeadershipLayout
  ]=useState(false);
  const [editingDescription,setEditingDescription]=
    useState<number|null>(null);
  const [descriptionDraft,setDescriptionDraft]=
    useState('');
  const [savingDescription,setSavingDescription]=
    useState(false);
  const [error,setError]=useState('');

  const [historyModalType,setHistoryModalType]=
    useState<'SPL'|'Scoutmaster'|null>(null);
  const [historyStartYear,setHistoryStartYear]=
    useState('');
  const [historyEndYear,setHistoryEndYear]=
    useState('');
  const [historySplName,setHistorySplName]=
    useState('');
  const [historyAsplName,setHistoryAsplName]=
    useState('');
  const [historyScoutmasterName,setHistoryScoutmasterName]=
    useState('');
  const [historyModalError,setHistoryModalError]=
    useState('');
  const [savingHistory,setSavingHistory]=
    useState(false);

  const youthGridRef=
    useRef<HTMLDivElement|null>(null);

  const adultGridRef=
    useRef<HTMLDivElement|null>(null);

  const canEditLeadership=
    !!me?.isAdministrator||
    !!me?.permissions?.includes('LEAD');

  const canEditHistory=
    !!me?.isAdministrator||
    !!me?.permissions?.includes('HIST');

  const canEdit=
    canEditLeadership||
    canEditHistory;

  useEffect(()=>{
    if(!editMode){
      setEditing(false);
      cancelDescriptionEdit();
      resetHistoryModal();
      setLeadershipPositionModal(false);
      setLeadershipPositionToAdd('');
      setDraggedYouthPosition(null);
    }
  },[editMode]);

  const formatHistoryYears=(x:any)=>{
    const start=Number(x.start_year);
    const end=Number(x.end_year);

    return start===end?
      String(start):
      `${start}\u2013${end}`;
  };

  const measureLeadershipRows=()=>{
    const measureGrid=(
      grid:HTMLDivElement|null,
      selector:string
    )=>{
      if(!grid)
        return;

      const rows=
        Array.from(
          grid.querySelectorAll(selector)
        ) as HTMLElement[];

      if(!rows.length)
        return;

      const mobile=
        window.matchMedia(
          '(max-width:800px)'
        ).matches;

      if(mobile){
        rows.forEach(row=>
          row.style.removeProperty('height')
        );

        grid.style.removeProperty(
          '--leadership-row-height'
        );

        return;
      }

      rows.forEach(row=>{
        row.style.height='auto';
      });

      const tallest=Math.max(
        ...rows.map(row=>
          Math.ceil(
            row.getBoundingClientRect().height
          )
        )
      );

      grid.style.setProperty(
        '--leadership-row-height',
        `${tallest}px`
      );
    };

    measureGrid(
      youthGridRef.current,
      '.leadership-holder-row'
    );

    measureGrid(
      adultGridRef.current,
      '.leadership-adult-row'
    );
  };

  useLayoutEffect(()=>{
    measureLeadershipRows();

    const frame=
      window.requestAnimationFrame(
        measureLeadershipRows
      );

    const observer=
      new ResizeObserver(
        measureLeadershipRows
      );

    if(youthGridRef.current)
      observer.observe(
        youthGridRef.current
      );

    if(adultGridRef.current)
      observer.observe(
        adultGridRef.current
      );

    window.addEventListener(
      'resize',
      measureLeadershipRows
    );

    document.fonts?.ready.then(
      measureLeadershipRows
    );

    return()=>{
      window.cancelAnimationFrame(frame);
      observer.disconnect();

      window.removeEventListener(
        'resize',
        measureLeadershipRows
      );
    };
  },[
    d,
    editing,
    editingDescription
  ]);

  const load=async()=>{
    try{
      setError('');

      const x=
        await api('/leadership');

      setD(x);
    }catch(e:any){
      setError(
        e?.message||
        'Unable to load leadership.'
      );
    }
  };

  useEffect(()=>{
    load();
  },[]);

const updateYouthLeadershipLayout=async(
  ids:number[]
)=>{
  try{
    setSavingLeadershipLayout(true);
    setError('');

    await put(
      '/admin/leadership-order',
      {ids}
    );

    await load();

    return true;
  }catch(e:any){
    setError(
      e?.message||
      'Unable to save Youth Leaders.'
    );

    return false;
  }finally{
    setSavingLeadershipLayout(false);
    setDraggedYouthPosition(null);
  }
};

const addYouthLeadershipPosition=async(
  event:React.FormEvent
)=>{
  event.preventDefault();

  const id=
    Number(
      leadershipPositionToAdd
    );

  if(!Number.isInteger(id))
    return;

  const ids=[
    ...d.positions.map(
      (x:any)=>Number(x.id)
    ),
    id
  ];

  const saved=
    await updateYouthLeadershipLayout(
      ids
    );

  if(saved){
    setLeadershipPositionToAdd('');
    setLeadershipPositionModal(false);
  }
};

const removeYouthLeadershipPosition=async(
  id:number
)=>{
  const ids=
    d.positions
      .map(
        (x:any)=>Number(x.id)
      )
      .filter(
        (positionId:number)=>
          positionId!==id
      );

  await updateYouthLeadershipLayout(
    ids
  );
};

const moveYouthLeadershipPosition=async(
  sourceId:number,
  targetId:number
)=>{
  if(sourceId===targetId)
    return;

  const ids=
    d.positions.map(
      (x:any)=>Number(x.id)
    );

  const sourceIndex=
    ids.indexOf(sourceId);

  const targetIndex=
    ids.indexOf(targetId);

  if(
    sourceIndex<0||
    targetIndex<0
  )
    return;

  const [
    moved
  ]=ids.splice(
    sourceIndex,
    1
  );

  ids.splice(
    targetIndex,
    0,
    moved
  );

  await updateYouthLeadershipLayout(
    ids
  );
};
  
  const startDescriptionEdit=(x:any)=>{
    setEditingDescription(
      Number(x.id)
    );

    setDescriptionDraft(
      String(
        x.description||
        'Description'
      )
    );
  };

  const cancelDescriptionEdit=()=>{
    setEditingDescription(null);
    setDescriptionDraft('');
  };

  const saveDescription=async(x:any)=>{
    try{
      setSavingDescription(true);
      setError('');

      await put(
        `/admin/leadership/${x.id}`,
        {
          description:
            descriptionDraft
        }
      );

      setD((current:any)=>({
        ...current,
        positions:
          current.positions.map(
            (position:any)=>
              Number(position.id)===
              Number(x.id)?
                {
                  ...position,
                  description:
                    descriptionDraft.trim()||
                    'Description'
                }:
                position
          )
      }));

      cancelDescriptionEdit();
    }catch(e:any){
      setError(
        e?.message||
        'Unable to save description.'
      );
    }finally{
      setSavingDescription(false);
    }
  };

  const resetHistoryModal=()=>{
    setHistoryModalType(null);
    setHistoryStartYear('');
    setHistoryEndYear('');
    setHistorySplName('');
    setHistoryAsplName('');
    setHistoryScoutmasterName('');
    setHistoryModalError('');
    setSavingHistory(false);
  };

  const openHistoryModal=(
    type:'SPL'|'Scoutmaster'
  )=>{
    setHistoryModalType(type);
    setHistoryStartYear('');
    setHistoryEndYear('');
    setHistorySplName('');
    setHistoryAsplName('');
    setHistoryScoutmasterName('');
    setHistoryModalError('');
  };

  const deleteHistoryEntry=async(x:any)=>{
    const label=
      x.type==='Scoutmaster'?
        x.scoutmaster_name:
        [x.spl_name,x.aspl_name]
          .filter(Boolean)
          .join(' / ');

    if(!window.confirm(
      `Delete ${formatHistoryYears(x)} leadership history entry for ${label}?`
    ))
      return;

    try{
      setError('');

      await api(
        `/admin/leadership-history/${x.id}`,
        {method:'DELETE'}
      );

      await load();
    }catch(e:any){
      setError(
        e?.message||
        'Unable to delete the leadership history entry.'
      );
    }
  };

  const addHistoryEntry=async(
    event:React.FormEvent
  )=>{
    event.preventDefault();
    setHistoryModalError('');

    if(!historyModalType)
      return;

    if(historyModalType==='SPL'){
      if(
        !historySplName.trim()&&
        !historyAsplName.trim()
      ){
        setHistoryModalError(
          'Enter a Senior Patrol Leader or Assistant Senior Patrol Leader.'
        );
        return;
      }
    }else if(!historyScoutmasterName.trim()){
      setHistoryModalError(
        'Scoutmaster is required.'
      );
      return;
    }

    const validateYear=(value:string)=>{
      if(!value.trim())
        return true;

      const year=Number(value);

      return Number.isInteger(year)&&year>=1;
    };

    if(
      !validateYear(historyStartYear)||
      !validateYear(historyEndYear)
    ){
      setHistoryModalError(
        'Year must be a valid whole number.'
      );
      return;
    }

    if(
      historyStartYear.trim()&&
      historyEndYear.trim()&&
      Number(historyStartYear)>
      Number(historyEndYear)
    ){
      setHistoryModalError(
        'Start Year cannot be after End Year.'
      );
      return;
    }

    try{
      setSavingHistory(true);
      setError('');

      await post(
        '/admin/leadership-history',
        {
          type:historyModalType,
          start_year:historyStartYear,
          end_year:historyEndYear,
          spl_name:historySplName,
          aspl_name:historyAsplName,
          scoutmaster_name:historyScoutmasterName
        }
      );

      await load();
      resetHistoryModal();
    }catch(e:any){
      setHistoryModalError(
        e?.message||
        'Unable to add the leadership history entry.'
      );
    }finally{
      setSavingHistory(false);
    }
  };

  if(!d)
    return <Page title="Leadership">
      {error&&
        <p className="error">
          {error}
        </p>
      }
    </Page>;

  const splHistory=
    d.history?.spl??[];

  const scoutmasterHistory=
    d.history?.scoutmaster??[];

  return <Page
    title="Leadership"
    actions={
      editMode&&canEdit&&
      <div className="leadership-page-actions">
        <button
          type="button"
          className="button leadership-edit-button"
          onClick={()=>{
            setEditing(
              value=>!value
            );

            if(editing)
              cancelDescriptionEdit();
          }}
        >
          {editing?'Done':'Edit'}
        </button>
      </div>
    }
  >
    {error&&
      <p className="error">
        {error}
      </p>
    }

<section>
        {me&&
          <div className="leadership-section-header">
            <h2>Youth Leaders</h2>
      
            {editing&&canEditLeadership&&
              <button
                type="button"
                className="home-add-button leadership-section-add-button"
                aria-label="Add Youth Leader position"
                onClick={()=>{
                  setLeadershipPositionToAdd('');
                  setLeadershipPositionModal(true);
                }}
              >
                +
              </button>
            }
          </div>
        }
      
        <div className="leadership-section-content">
          <div
            className="leadership-youth-grid"
            ref={youthGridRef}
          >
            {d.positions.map((x:any)=>{
              return (
                <article
                  className={
                    'card leadership-youth-card'+
                    (
                      editing&&canEditLeadership?
                        ' leadership-youth-card-editing':
                        ''
                    )
                  }
                  key={x.id}
                  draggable={
                    editing&&canEditLeadership
                  }
                  onDragStart={()=>{
                    if(editing&&canEditLeadership)
                      setDraggedYouthPosition(
                        Number(x.id)
                      );
                  }}
                  onDragOver={e=>{
                    if(
                      editing&&
                      canEditLeadership&&
                      draggedYouthPosition!==null&&
                      draggedYouthPosition!==Number(x.id)
                    ){
                      e.preventDefault();
                    }
                  }}
                  onDrop={async e=>{
                    e.preventDefault();
                
                    if(
                      draggedYouthPosition!==null&&
                      draggedYouthPosition!==Number(x.id)
                    ){
                      await moveYouthLeadershipPosition(
                        draggedYouthPosition,
                        Number(x.id)
                      );
                    }
                  }}
                  onDragEnd={()=>
                    setDraggedYouthPosition(null)
                  }
                >
                  <div className="leadership-youth-card-header">
                    <h3 className="leadership-card-title">
                      {x.name}
                    </h3>
                
                    {editing&&canEditLeadership&&
                      <div className="leadership-youth-card-actions">
                        <button
                          type="button"
                          className="leadership-remove-button"
                          aria-label={`Remove ${x.name} from Youth Leaders`}
                          onClick={()=>
                            removeYouthLeadershipPosition(
                              Number(x.id)
                            )
                          }
                        >
                          −
                        </button>
                    
                        <button
                          type="button"
                          className="leadership-change-button"
                          onClick={()=>
                            startDescriptionEdit(x)
                          }
                        >
                          Change
                        </button>
                      </div>
                    }
                  </div>

                  {x.holders.length>0&&
                    <div className="leadership-holder-list">
                      {x.holders.map(
                        (holder:any)=>
                          <div
                            className="leadership-holder-row"
                            key={holder.id}
                          >
                            <div className="leadership-holder-name">
                              {holder.name}
                            </div>

                            {(
                              x.name==='Patrol Leader'||
                              x.name==='Assistant Patrol Leader'
                            )&&
                              holder.patrol&&
                              <div className="leadership-holder-subtitle">
                                {holder.patrol}
                              </div>
                            }
                          </div>
                      )}
                    </div>
                  }

                  <div className="leadership-description-section">
                    {editingDescription===
                      Number(x.id)?
                      <div className="leadership-description-editor">
                        <textarea
                          value={descriptionDraft}
                          onChange={e=>
                            setDescriptionDraft(
                              e.target.value
                            )
                          }
                        />

                        <div className="leadership-description-actions">
                          <button
                            type="button"
                            className="button primary"
                            disabled={savingDescription}
                            onClick={()=>
                              saveDescription(x)
                            }
                          >
                            Save
                          </button>

                          <button
                            type="button"
                            className="button"
                            disabled={savingDescription}
                            onClick={
                              cancelDescriptionEdit
                            }
                          >
                            Cancel
                          </button>
                        </div>
                      </div>:
                      <p className="leadership-description">
                        {x.description}
                      </p>
                    }
                  </div>
                </article>
              );
            })}
          </div>
        </div>
    </section>

    {me&&
      <section>
        <h2>Adult Leaders</h2>

        <div className="leadership-section-content">
          <div
            className="leadership-adult-grid"
            ref={adultGridRef}
          >
            <article className="card leadership-adult-card">
              <h3 className="leadership-card-title">
                Executive Leadership
              </h3>

              <div className="leadership-adult-list">
                {d.adult.executive.map(
                  (x:any)=>
                    <div
                      className="leadership-adult-row"
                      key={`${x.id}-${x.title}`}
                    >
                      <div className="leadership-adult-name">
                        {x.name}
                      </div>

                      <div className="leadership-adult-title">
                        {x.title}
                      </div>
                    </div>
                )}
              </div>
            </article>

            <article className="card leadership-adult-card">
              <h3 className="leadership-card-title">
                Assistant Scoutmasters
              </h3>

              <div className="leadership-adult-list">
                {d.adult.assistantScoutmasters.map(
                  (x:any)=>
                    <div
                      className="leadership-adult-row leadership-adult-row-name-only"
                      key={x.id}
                    >
                      <div className="leadership-adult-name">
                        {x.name}
                      </div>
                    </div>
                )}
              </div>
            </article>

            <article className="card leadership-adult-card">
              <h3 className="leadership-card-title">
                Committee Members
              </h3>

              <div className="leadership-adult-list">
                {d.adult.committee.map(
                  (x:any)=>
                    <div
                      className="leadership-adult-row"
                      key={x.id}
                    >
                      <div className="leadership-adult-name">
                        {x.name}
                      </div>

                      <div className="leadership-adult-title">
                        {x.title}
                      </div>
                    </div>
                )}
              </div>
            </article>
          </div>
        </div>
    </section>
      }

    {me&&
      <section>
        <div className="leadership-section-header">
          <h2>Senior Patrol Leader History</h2>

        {editing&&canEditHistory&&
          <button
            type="button"
            className="home-add-button leadership-section-add-button"
            aria-label="Add Senior Patrol Leader history"
            onClick={()=>
              openHistoryModal('SPL')
            }
          >
            +
          </button>
        }
      </div>

        <div className="leadership-section-content">
          {splHistory.length?
            <div className="leadership-history-grid">
              {splHistory.map((x:any)=>(
                <article
                  className="card leadership-history-card"
                  key={x.id}
                >
                  <div className="leadership-history-card-head">
                    <h3 className="leadership-history-years">
                      {formatHistoryYears(x)}
                    </h3>

                    {editing&&canEditHistory&&
                      <button
                        type="button"
                        className="leadership-history-delete-button"
                        aria-label="Delete Senior Patrol Leader history entry"
                        onClick={()=>
                          deleteHistoryEntry(x)
                        }
                      >
                        −
                      </button>
                    }
                  </div>

                  <div className="leadership-history-person-list">
                    {x.spl_name&&
                      <div className="leadership-history-person">
                        <div className="leadership-history-title">
                          SPL
                        </div>

                        <div className="leadership-history-name">
                          {x.spl_name}
                        </div>
                      </div>
                    }

                    {x.aspl_name&&
                      <div className="leadership-history-person">
                        <div className="leadership-history-title">
                          ASPL
                        </div>

                        <div className="leadership-history-name">
                          {x.aspl_name}
                        </div>
                      </div>
                    }
                  </div>
                </article>
              ))}
            </div>:
            <p className="muted">
              No Senior Patrol Leader history is currently listed.
            </p>
          }
        </div>
    </section>
    }

    {me&&
      <section>
        <div className="leadership-section-header">
          <h2>Scoutmaster History</h2>

        {editing&&canEditHistory&&
          <button
            type="button"
            className="home-add-button leadership-section-add-button"
            aria-label="Add Scoutmaster history"
            onClick={()=>
              openHistoryModal('Scoutmaster')
            }
          >
            +
          </button>
        }
      </div>

        <div className="leadership-section-content">
          {scoutmasterHistory.length?
            <div className="leadership-history-grid">
              {scoutmasterHistory.map((x:any)=>(
                <article
                  className="card leadership-history-card"
                  key={x.id}
                >
                  <div className="leadership-history-card-head">
                    <h3 className="leadership-history-years">
                      {formatHistoryYears(x)}
                    </h3>

                    {editing&&canEditHistory&&
                      <button
                        type="button"
                        className="leadership-history-delete-button"
                        aria-label="Delete Scoutmaster history entry"
                        onClick={()=>
                          deleteHistoryEntry(x)
                        }
                      >
                        −
                      </button>
                    }
                  </div>

                  <div className="leadership-history-person-list">
                    <div className="leadership-history-person">
                      <div className="leadership-history-name">
                        {x.scoutmaster_name}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>:
            <p className="muted">
              No Scoutmaster history is currently listed.
            </p>
          }
        </div>
    </section>
    }

    {historyModalType&&
      <div
        className="modal-backdrop"
        onMouseDown={e=>{
          if(e.target===e.currentTarget)
            resetHistoryModal();
        }}
      >
        <div
          className="modal-card leadership-history-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="leadership-history-modal-title"
        >
          <div className="modal-header">
            <h2 id="leadership-history-modal-title">
              Add {historyModalType==='SPL'?
                'Senior Patrol Leader History':
                'Scoutmaster History'}
            </h2>

            <button
              type="button"
              className="modal-close"
              aria-label="Close"
              onClick={resetHistoryModal}
            >
              ×
            </button>
          </div>

          <form
            className="form leadership-history-form"
            onSubmit={addHistoryEntry}
          >
            <div className="leadership-history-form-row">
              <label>
                Start Year
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  value={historyStartYear}
                  onChange={e=>
                    setHistoryStartYear(
                      e.target.value
                    )
                  }
                />
              </label>

              <label>
                End Year
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  value={historyEndYear}
                  onChange={e=>
                    setHistoryEndYear(
                      e.target.value
                    )
                  }
                />
              </label>
            </div>

            {historyModalType==='SPL'?
              <>
                <label>
                  Senior Patrol Leader
                  <input
                    value={historySplName}
                    onChange={e=>
                      setHistorySplName(
                        e.target.value
                      )
                    }
                  />
                </label>

                <label>
                  Assistant Senior Patrol Leader
                  <input
                    value={historyAsplName}
                    onChange={e=>
                      setHistoryAsplName(
                        e.target.value
                      )
                    }
                  />
                </label>
              </>:
              <label>
                Scoutmaster
                <input
                  value={historyScoutmasterName}
                  onChange={e=>
                    setHistoryScoutmasterName(
                      e.target.value
                    )
                  }
                  required
                />
              </label>
            }

            {historyModalError&&
              <p className="error">
                {historyModalError}
              </p>
            }

            <div className="button-row">
              <button
                type="submit"
                className="primary"
                disabled={savingHistory}
              >
                Add History Entry
              </button>

              <button
                type="button"
                disabled={savingHistory}
                onClick={resetHistoryModal}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    {leadershipPositionModal&&
  <div
    className="modal-backdrop"
    onMouseDown={e=>{
      if(e.target===e.currentTarget)
        setLeadershipPositionModal(false);
    }}
  >
    <div
      className="modal-card leadership-position-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leadership-position-modal-title"
    >
      <div className="modal-header">
        <h2 id="leadership-position-modal-title">
          Add Youth Leader Position
        </h2>

        <button
          type="button"
          className="modal-close"
          aria-label="Close"
          onClick={()=>
            setLeadershipPositionModal(false)
          }
        >
          ×
        </button>
      </div>

      <form
        className="form leadership-position-form"
        onSubmit={addYouthLeadershipPosition}
      >
        <label>
          Position
          <select
            value={leadershipPositionToAdd}
            onChange={e=>
              setLeadershipPositionToAdd(
                e.target.value
              )
            }
            disabled={savingLeadershipLayout}
          >
            <option value="">
              Select a position
            </option>

            {(d.availablePositions??[])
              .filter(
                (x:any)=>
                  !Number(x.public_visible)
              )
              .sort(
                (a:any,b:any)=>
                  String(a.name).localeCompare(
                    String(b.name)
                  )
              )
              .map(
                (x:any)=>
                  <option
                    key={x.id}
                    value={x.id}
                  >
                    {x.name}
                  </option>
              )
            }
          </select>
        </label>

        <div className="button-row">
          <button
            type="submit"
            className="primary"
            disabled={
              savingLeadershipLayout||
              !leadershipPositionToAdd
            }
          >
            Add Position
          </button>

          <button
            type="button"
            disabled={savingLeadershipLayout}
            onClick={()=>
              setLeadershipPositionModal(false)
            }
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
}
  </Page>
}

function Advancement({
  me,
  editMode
}:{
  me:any,
  editMode:boolean
}){
  const [d,setD]=useState<any>();
  const [error,setError]=useState('');
  const [editing,setEditing]=useState(false);
  const [selectedRank,setSelectedRank]=
    useState<string|null>(null);
  const [selectedRequirements,setSelectedRequirements]=
    useState<Record<number,boolean>>({});
  const [showAddRequirementModal,setShowAddRequirementModal]=
    useState(false);
  const [requirementName,setRequirementName]=
    useState('');
  const [resourceLink,setResourceLink]=
    useState('');
  const [requirementError,setRequirementError]=
    useState('');
  const [savingRequirement,setSavingRequirement]=
    useState(false);
  const [draggedRequirement,setDraggedRequirement]=
    useState<number|null>(null);
  const [selectedAwards,setSelectedAwards]=
  useState<Record<number,boolean>>({});
  const [showAddAwardModal,setShowAddAwardModal]=
    useState(false);
  const [awardName,setAwardName]=
    useState('');
  const [awardResourceLink,setAwardResourceLink]=
    useState('');
  const [awardError,setAwardError]=
    useState('');
  const [savingAward,setSavingAward]=
    useState(false);

  const canEdit=
    !!me?.isAdministrator||
    !!me?.permissions?.includes('ADV');

  useEffect(()=>{
    if(!editMode){
      setEditing(false);
      setSelectedRequirements({});
      setSelectedAwards({});
      setShowAddRequirementModal(false);
      setShowAddAwardModal(false);
    }
  },[editMode]);

  const ranks=[
    'Scout',
    'Tenderfoot',
    'Second Class',
    'First Class',
    'Star',
    'Life',
    'Eagle Scout'
  ];

  const rankImages:Record<string,string>={
    'Scout':'scout.png',
    'Tenderfoot':'tenderfoot.png',
    'Second Class':'second-class.png',
    'First Class':'first-class.png',
    'Star':'star.png',
    'Life':'life.png',
    'Eagle Scout':'eagle-scout.png'
  };

  const load=async()=>{
    try{
      setError('');
      setD(
        await api('/advancement')
      );
    }catch(e:any){
      setError(
        e?.message||
        'Unable to load advancement information.'
      );
    }
  };

  useEffect(()=>{
    load();
  },[]);

  const openRank=(rank:string)=>{
    setSelectedRank(rank);
    setSelectedRequirements({});
  };

  const closeRank=()=>{
    setSelectedRank(null);
    setSelectedRequirements({});
    setShowAddRequirementModal(false);
  };

  const openAddRequirement=()=>{
    setRequirementName('');
    setResourceLink('');
    setRequirementError('');
    setShowAddRequirementModal(true);
  };

  const closeAddRequirement=()=>{
    if(savingRequirement)
      return;

    setShowAddRequirementModal(false);
    setRequirementName('');
    setResourceLink('');
    setRequirementError('');
  };

  const selectedIds=
    Object.entries(
      selectedRequirements
    )
      .filter(([,selected])=>selected)
      .map(([id])=>Number(id));

  const toggleRequirement=(id:number)=>{
    setSelectedRequirements(current=>({
      ...current,
      [id]:!current[id]
    }));
  };

const selectedAwardIds=
  Object.entries(
    selectedAwards
  )
    .filter(([,selected])=>selected)
    .map(([id])=>Number(id));

const toggleAward=(id:number)=>{
  setSelectedAwards(current=>({
    ...current,
    [id]:!current[id]
  }));
};

const openAddAward=()=>{
  setAwardName('');
  setAwardResourceLink('');
  setAwardError('');
  setShowAddAwardModal(true);
};

const closeAddAward=()=>{
  if(savingAward)
    return;

  setShowAddAwardModal(false);
  setAwardName('');
  setAwardResourceLink('');
  setAwardError('');
};

const deleteSelectedAwards=async()=>{
  if(!selectedAwardIds.length)
    return;

  if(!window.confirm(
    `Delete ${selectedAwardIds.length} selected award${selectedAwardIds.length===1?'':'s'}?`
  ))
    return;

  try{
    setError('');

    await post(
      '/admin/awards/delete',
      {
        ids:selectedAwardIds
      }
    );

    setSelectedAwards({});
    await load();
  }catch(e:any){
    setError(
      e?.message||
      'Unable to delete the selected awards.'
    );
  }
};

const addAward=async(
  e:React.FormEvent
)=>{
  e.preventDefault();

  const name=
    awardName.trim();

  const link=
    awardResourceLink.trim();

  if(!name){
    setAwardError(
      'Award is required.'
    );
    return;
  }

  if(
    link&&
    !/^https?:\/\//i.test(link)
  ){
    setAwardError(
      'Resource Link must begin with http:// or https://.'
    );
    return;
  }

  try{
    setSavingAward(true);
    setAwardError('');
    setError('');

    await post(
      '/admin/awards',
      {
        name,
        url:link
      }
    );

    await load();
    closeAddAward();
  }catch(e:any){
    setAwardError(
      e?.message||
      'Unable to add the award.'
    );
  }finally{
    setSavingAward(false);
  }
};

  const moveRequirement=async(
    id:number,
    position:number
  )=>{
    if(occupiedPositions.has(position))
      return;

    try{
      await put(
        `/admin/advancement-requirements/${id}/position`,
        {position}
      );

      await load();
    }catch(e:any){
      setError(
        e?.message||
        'Unable to move the requirement.'
      );
    }finally{
      setDraggedRequirement(null);
    }
  };

  const deleteSelectedRequirements=async()=>{
    if(!selectedIds.length)
      return;

    if(!window.confirm(
      `Delete ${selectedIds.length} selected requirement${selectedIds.length===1?'':'s'}?`
    ))
      return;

    try{
      setError('');

      await post(
        '/admin/advancement-requirements/delete',
        {
          ids:selectedIds
        }
      );

      setSelectedRequirements({});
      await load();
    }catch(e:any){
      setError(
        e?.message||
        'Unable to delete the selected requirements.'
      );
    }
  };

  const addRequirement=async(
    e:React.FormEvent
  )=>{
    e.preventDefault();

    if(!selectedRank)
      return;

    const name=
      requirementName.trim();

    const link=
      resourceLink.trim();

    if(!name){
      setRequirementError(
        'Requirement is required.'
      );
      return;
    }

    if(
      link&&
      !/^https?:\/\//i.test(link)
    ){
      setRequirementError(
        'Resource Link must begin with http:// or https://.'
      );
      return;
    }

    try{
      setSavingRequirement(true);
      setRequirementError('');
      setError('');

      await post(
        '/admin/advancement-requirements',
        {
          rank:selectedRank,
          requirement_name:name,
          resource_link:link
        }
      );

      await load();
      closeAddRequirement();
    }catch(e:any){
      setRequirementError(
        e?.message||
        'Unable to add the requirement.'
      );
    }finally{
      setSavingRequirement(false);
    }
  };

  if(!d)
    return <Page title="Advancement">
      {error?
        <p className="error">
          {error}
        </p>:
        <Loading/>
      }
    </Page>;

  const requirements=
    d.requirements??[];

  const selectedRequirementsForRank=
    selectedRank?
      requirements
        .filter(
          (x:any)=>x.rank===selectedRank
        )
        .sort(
          (a:any,b:any)=>
            Number(a.visible_order)-
            Number(b.visible_order)
        ):
      [];

  const occupiedPositions=new Set<number>(
    selectedRequirementsForRank.map(
      (x:any)=>Number(x.visible_order)
    )
  );

  const requirementsByPosition=
    new Map<number,any>(
      selectedRequirementsForRank.map(
        (x:any)=>[
          Number(x.visible_order),
          x
        ]
      )
    );

const usedRows: number[]=[
  ...new Set<number>(
    selectedRequirementsForRank.map(
      (x:any)=>
        Math.floor(
          Number(x.visible_order)/7
        )
    )
  )
].sort(
  (a:number,b:number)=>a-b
);

const usedColumns: number[]=[
  ...new Set<number>(
    selectedRequirementsForRank.map(
      (x:any)=>
        Number(x.visible_order)%7
    )
  )
].sort(
  (a:number,b:number)=>a-b
);

  const normalColumns=
    Math.max(
      1,
      usedColumns.length
    );

  const advancementModalColumns=
    editing?
      7:
      normalColumns;

  const advancementGridWidth=
    advancementModalColumns*64+
    (advancementModalColumns-1)*8;

  const advancementModalWidth=
    advancementGridWidth+46;

  const hasAvailableSpace=
    occupiedPositions.size<91;

  return <Page
    title="Advancement"
    actions={
      editMode&&canEdit&&
      <button
        type="button"
        className="button leadership-edit-button"
        onClick={()=>{
          setEditing(value=>!value);
          setSelectedRequirements({});
          setSelectedAwards({});
        }}
      >
        {editing?'Done':'Edit'}
      </button>
    }
  >
    {error&&
      <p className="error">
        {error}
      </p>
    }
    
    <div className="advancement-sections">
    <section>
      <h2>Rank Requirements</h2>

      <div className="advancement-rank-grid">
        {ranks.map(rank=>
          <button
            type="button"
            className="advancement-rank-button"
            key={rank}
            onClick={()=>
              openRank(rank)
            }
            aria-label={
              `${rank}`
            }
          >
            <img
              src={
                `/images/advancement/${rankImages[rank]}`
              }
              alt=""
            />
          </button>
        )}
      </div>
    </section>

    <section>
      <h2>Merit Badges</h2>

      <p>
        Merit badges provide Scouts opportunities to learn about subjects
        and complete requirements with guidance from counselors.
      </p>

      <a
        className="primary button"
        href="https://www.scouting.org/skills/merit-badges/"
        target="_blank"
        rel="noreferrer"
      >
        Start Earning
      </a>
    </section>

<section>
  <h2>Awards</h2>

  {editing&&canEdit&&
    <div className="advancement-awards-actions">
      <button
        type="button"
        className="home-add-button"
        aria-label="Add award"
        onClick={openAddAward}
      >
        +
      </button>

      <button
        type="button"
        className="home-history-delete-button"
        aria-label="Delete selected awards"
        disabled={!selectedAwardIds.length}
        onClick={
          deleteSelectedAwards
        }
      >
        −
      </button>
    </div>
  }

  <div className="advancement-awards-grid">
    {d.awards.map((a:any)=>
      <div
        className="advancement-award-item"
        key={a.id}
      >
        <a
          className={
            'button advancement-award-button '+
            (
              !a.url?
                'disabled':
                ''
            )
          }
          href={a.url||undefined}
          target="_blank"
          rel="noreferrer"
          onClick={e=>{
            if(
              editing||
              !a.url
            )
              e.preventDefault();
          }}
        >
          {a.name}
        </a>

        {editing&&canEdit&&
          <label className="advancement-award-select">
            <input
              type="checkbox"
              checked={
                !!selectedAwards[
                  Number(a.id)
                ]
              }
              onChange={()=>
                toggleAward(
                  Number(a.id)
                )
              }
              aria-label={
                `Select ${a.name}`
              }
            />
          </label>
        }
      </div>
    )}
  </div>
</section>
    </div>

{selectedRank&&
  <div
    className="modal-backdrop advancement-rank-modal-backdrop"
        onMouseDown={e=>{
          if(
            e.target===e.currentTarget&&
            !showAddRequirementModal
          )
            closeRank();
        }}
      >
<div
  className="modal-card advancement-rank-modal"
  role="dialog"
  aria-modal="true"
  data-editing={editing?'true':'false'}
  style={{
    '--advancement-modal-width':
      `${advancementModalWidth}px`,
    '--advancement-normal-columns':
      `${normalColumns}`
  } as React.CSSProperties}
>
          <div className="modal-header">
            <h2>
              {selectedRank}
            </h2>

            <div className="advancement-rank-modal-actions">
              {editing&&canEdit&&
                <>
<button
  type="button"
  className={
    'home-add-button '+
    (
      !hasAvailableSpace?
        'disabled':
        ''
    )
  }
  aria-label="Add requirement"
  disabled={!hasAvailableSpace}
  onClick={openAddRequirement}
>
  +
</button>

                  <button
                    type="button"
                    className="home-history-delete-button"
                    aria-label="Delete selected requirements"
                    disabled={!selectedIds.length}
                    onClick={
                      deleteSelectedRequirements
                    }
                  >
                    −
                  </button>
                </>
              }

              <button
                type="button"
                className="modal-close"
                aria-label="Close"
                onClick={closeRank}
              >
                ×
              </button>
            </div>
          </div>

{editing?
  <div className="advancement-edit-grid">
    {Array.from(
      {length:91},
      (_,position)=>{
        const requirement=
          selectedRequirementsForRank.find(
            (x:any)=>
              Number(x.visible_order)===
              position
          );

        const row=
          Math.floor(position/7);

        const col=
          position%7;

        return (
          <div
            className={
              'advancement-grid-cell '+
              (
                requirement?
                  'advancement-grid-cell-filled':
                  ''
              )
            }
            key={position}
            onDragOver={e=>{
              if(
                draggedRequirement!==null&&
                !requirement
              )
                e.preventDefault();
            }}
            onDrop={e=>{
              e.preventDefault();

              if(
                draggedRequirement!==null&&
                !requirement
              )
                moveRequirement(
                  draggedRequirement,
                  position
                );
            }}
            data-row={row}
            data-column={col}
          >
            {requirement&&
<div
  className="advancement-requirement-item"
  draggable={editing}
  onDragStart={()=>
    setDraggedRequirement(
      Number(requirement.id)
    )
  }
  onDragEnd={()=>
    setDraggedRequirement(null)
  }
>
  <a
    className={
      'button advancement-requirement-button '+
      (
        !requirement.video_url?
          'disabled':
          ''
      )
    }
    href={
      requirement.video_url||
      undefined
    }
    target="_blank"
    rel="noreferrer"
    onClick={e=>{
      if(editing||!requirement.video_url)
        e.preventDefault();
    }}
  >
                  {requirement.requirement_name}
                </a>

                <label className="advancement-requirement-select">
                  <input
                    type="checkbox"
                    checked={
                      !!selectedRequirements[
                        Number(requirement.id)
                      ]
                    }
                    onChange={()=>
                      toggleRequirement(
                        Number(requirement.id)
                      )
                    }
                    aria-label={
                      `Select ${requirement.requirement_name}`
                    }
                  />
                </label>
              </div>
            }
          </div>
        );
      }
    )}
  </div>:
  selectedRequirementsForRank.length?
<div
  className="advancement-normal-grid"
  style={{
    '--advancement-normal-columns':
      `${normalColumns}`
  } as React.CSSProperties}
>
{usedRows.flatMap((row:number)=>
  usedColumns.map((column:number)=>{
          const position=
            row*7+column;

          const requirement=
            requirementsByPosition.get(
              position
            );

          return (
            <div
              className={
                'advancement-grid-cell '+
                (
                  requirement?
                    'advancement-grid-cell-filled':
                    ''
                )
              }
              key={`${row}-${column}`}
            >
              {requirement&&
                <a
                  className={
                    'button advancement-requirement-button '+
                    (
                      !requirement.video_url?
                        'disabled':
                        ''
                    )
                  }
                  href={
                    requirement.video_url||
                    undefined
                  }
                  target="_blank"
                  rel="noreferrer"
                  onClick={e=>{
                    if(
                      !requirement.video_url
                    )
                      e.preventDefault();
                  }}
                >
                  {requirement.requirement_name}
                </a>
              }
            </div>
          );
        })
      )}
    </div>:
    <p className="muted">
      No requirements have been added yet.
    </p>
}
        </div>
      </div>
    }

    {showAddRequirementModal&&
      selectedRank&&
      <div
        className="modal-backdrop advancement-add-modal-backdrop"
        onMouseDown={e=>{
          if(e.target===e.currentTarget)
            closeAddRequirement();
        }}
      >
        <div
          className="modal-card advancement-add-modal"
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-header">
            <h2>Add Requirement</h2>

            <button
              type="button"
              className="modal-close"
              aria-label="Close"
              onClick={closeAddRequirement}
            >
              ×
            </button>
          </div>

          <form
            className="form"
            onSubmit={addRequirement}
          >
            <label>
              Requirement
              <input
                value={requirementName}
                onChange={e=>
                  setRequirementName(
                    e.target.value
                  )
                }
                autoFocus
              />
            </label>

            <label>
              Resource Link
              <input
                type="url"
                value={resourceLink}
                onChange={e=>
                  setResourceLink(
                    e.target.value
                  )
                }
                placeholder="https://"
              />
            </label>

            {requirementError&&
              <p className="error">
                {requirementError}
              </p>
            }

            <div className="button-row">
              <button
                type="submit"
                className="primary"
                disabled={savingRequirement}
              >
                Add Requirement
              </button>

              <button
                type="button"
                disabled={savingRequirement}
                onClick={closeAddRequirement}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    {showAddAwardModal&&
  <div
    className="modal-backdrop advancement-add-modal-backdrop"
    onMouseDown={e=>{
      if(e.target===e.currentTarget)
        closeAddAward();
    }}
  >
    <div
      className="modal-card advancement-add-modal"
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-header">
        <h2>Add Award</h2>

        <button
          type="button"
          className="modal-close"
          aria-label="Close"
          onClick={closeAddAward}
        >
          ×
        </button>
      </div>

      <form
        className="form"
        onSubmit={addAward}
      >
        <label>
          Award
          <input
            value={awardName}
            onChange={e=>
              setAwardName(
                e.target.value
              )
            }
            autoFocus
          />
        </label>

        <label>
          Resource Link
          <input
            type="url"
            value={awardResourceLink}
            onChange={e=>
              setAwardResourceLink(
                e.target.value
              )
            }
            placeholder="https://"
          />
        </label>

        {awardError&&
          <p className="error">
            {awardError}
          </p>
        }

        <div className="button-row">
          <button
            type="submit"
            className="primary"
            disabled={savingAward}
          >
            Add Award
          </button>

          <button
            type="button"
            disabled={savingAward}
            onClick={closeAddAward}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
}
  </Page>
}

function Uniform({
  me,
  editMode
}:{
  me:any,
  editMode:boolean
}){
  const [d,setD]=useState<any>();
  const [editing,setEditing]=useState(false);
  const [labelModal,setLabelModal]=
    useState<'add'|'edit'|'view'|null>(null);
  const [selectedLabel,setSelectedLabel]=
    useState<any|null>(null);
  const [draftX,setDraftX]=useState<number|null>(null);
  const [draftY,setDraftY]=useState<number|null>(null);
  const [nameDraft,setNameDraft]=useState('');
  const [descriptionDraft,setDescriptionDraft]=useState('');
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);

  const canEdit=
    !!me?.permissions?.includes('UNIF');

  useEffect(()=>{
    if(!editMode){
      setEditing(false);
      closeLabelModal();
    }
  },[editMode]);

  const load=async()=>{
    try{
      const x=await api('/uniform');
      setD(x);
    }catch(e:any){
      setError(
        e?.message||
        'Unable to load the uniform guide.'
      );
    }
  };

  useEffect(()=>{
    load();
  },[]);

  const closeLabelModal=()=>{
    setLabelModal(null);
    setSelectedLabel(null);
    setDraftX(null);
    setDraftY(null);
    setNameDraft('');
    setDescriptionDraft('');
  };

  const toggleEditing=()=>{
    setEditing(value=>!value);
    closeLabelModal();
  };

  const openAddLabel=(
    event:React.MouseEvent<HTMLDivElement>
  )=>{
    if(!editing)
      return;

    const image=
      event.currentTarget.querySelector(
        '.uniform-insignia-image'
      ) as HTMLImageElement|null;

    if(!image)
      return;

    const rect=image.getBoundingClientRect();

    if(!rect.width||!rect.height)
      return;

    const x=Math.max(
      0,
      Math.min(
        100,
        ((event.clientX-rect.left)/rect.width)*100
      )
    );

    const y=Math.max(
      0,
      Math.min(
        100,
        ((event.clientY-rect.top)/rect.height)*100
      )
    );

    setSelectedLabel(null);
    setDraftX(x);
    setDraftY(y);
    setNameDraft('');
    setDescriptionDraft('');
    setError('');
    setLabelModal('add');
  };

  const openLabel=(
    label:any,
    event:React.MouseEvent<HTMLButtonElement>
  )=>{
    event.stopPropagation();

    setSelectedLabel(label);
    setDraftX(Number(label.x_percent));
    setDraftY(Number(label.y_percent));
    setNameDraft(String(label.name||''));
    setDescriptionDraft(
      String(label.description||'')
    );
    setError('');
    setLabelModal(
      editing?
        'edit':
        'view'
    );
  };

  const saveLabel=async(
    event:React.FormEvent
  )=>{
    event.preventDefault();

    if(
      draftX==null||
      draftY==null
    )
      return;

    try{
      setSaving(true);
      setError('');

      if(labelModal==='add'){
        await post(
          '/admin/uniform-insignia',
          {
            x_percent:draftX,
            y_percent:draftY,
            name:nameDraft,
            description:descriptionDraft
          }
        );
      }else if(
        labelModal==='edit'&&
        selectedLabel
      ){
        await put(
          `/admin/uniform-insignia/${selectedLabel.id}`,
          {
            x_percent:draftX,
            y_percent:draftY,
            name:nameDraft,
            description:descriptionDraft
          }
        );
      }

      await load();
      closeLabelModal();
    }catch(e:any){
      setError(
        e?.message||
        'Unable to save the insignia label.'
      );
    }finally{
      setSaving(false);
    }
  };

  const deleteLabel=async()=>{
    if(
      !selectedLabel||
      saving
    )
      return;

    const title=
      String(selectedLabel.name||'').trim()||
      'Insignia';

    if(!window.confirm(
      `Delete the insignia label "${title}"?`
    ))
      return;

    try{
      setSaving(true);
      setError('');

      await api(
        `/admin/uniform-insignia/${selectedLabel.id}`,
        {method:'DELETE'}
      );

      await load();
      closeLabelModal();
    }catch(e:any){
      setError(
        e?.message||
        'Unable to delete the insignia label.'
      );
    }finally{
      setSaving(false);
    }
  };

  if(!d)
    return <Page title="Scout Uniform">
      {error?
        <p className="error">{error}</p>:
        <Loading/>
      }
    </Page>;

  const insignia=
    d.insignia??[];

  const displayLabels=
    labelModal==='add'&&
    draftX!=null&&
    draftY!=null?
      [
        ...insignia,
        {
          id:'draft',
          x_percent:draftX,
          y_percent:draftY
        }
      ]:
      insignia;

  return <Page title="Scout Uniform">
    {error&&
      <p className="error">{error}</p>
    }

    <div className="uniform-card-grid">
      <section className="card uniform-card">
        <h2>Class A Uniform</h2>
        <div className="uniform-image-frame">
        <ImgSlot src="/images/uniform/class-a.png"/>
        </div>
        <p>Class A is the troop's field uniform.</p>
      </section>

      <section className="card uniform-card">
        <h2>Class B Uniform</h2>
        <div className="uniform-image-frame">
        <ImgSlot src="/images/uniform/class-b.png"/>
        </div>
        <p>Class B is the troop's activity uniform.</p>
      </section>

      <section className="card uniform-insignia-card">
        <div className="uniform-card-header">
          <h2>Insignia Guide</h2>

          {editMode&&canEdit&&
            <button
              type="button"
              className="button uniform-edit-button"
              onClick={toggleEditing}
            >
              {editing?'Done':'Edit'}
            </button>
          }
        </div>

        <div
          className={
            'uniform-insignia-stage'+
            (editing?' editing':'')
          }
          onClick={openAddLabel}
        >
          <img
            className="uniform-insignia-image"
            src="/images/uniform/insignia.png"
            alt="Uniform insignia guide"
            draggable={false}
          />

          {displayLabels.map(
            (label:any,index:number)=>
              <button
                type="button"
                className={
                  'uniform-insignia-marker'+
                  (label.id==='draft'?' draft':'')
                }
                style={{
                  left:`${label.x_percent}%`,
                  top:`${label.y_percent}%`
                }}
                key={label.id}
                onClick={e=>
                  label.id==='draft'?
                    e.stopPropagation():
                    openLabel(label,e)
                }
                aria-label={
                  `Insignia ${index+1}`
                }
              >
                {index+1}
              </button>
          )}
        </div>

        {labelModal==='view'&&selectedLabel&&
          <div className="modal-backdrop">
            <div
              className="modal-card uniform-insignia-modal"
              role="dialog"
              aria-modal="true"
            >
              <div className="modal-header">
                <h2>
                  {String(selectedLabel.name||'').trim()||
                    'Insignia'}
                </h2>

                <button
                  type="button"
                  className="modal-close"
                  aria-label="Close"
                  onClick={closeLabelModal}
                >
                  ×
                </button>
              </div>

              {String(selectedLabel.description||'').trim()&&
                <p className="uniform-insignia-description">
                  {selectedLabel.description}
                </p>
              }
            </div>
          </div>
        }

        {(labelModal==='add'||labelModal==='edit')&&
          <div
            className="modal-backdrop"
            onMouseDown={e=>{
              if(e.target===e.currentTarget)
                closeLabelModal();
            }}
          >
            <div
              className="modal-card uniform-insignia-modal"
              role="dialog"
              aria-modal="true"
            >
              <div className="modal-header">
                <h2>
                  {labelModal==='add'?
                    'Add Label':
                    'Edit Label'}
                </h2>

                <button
                  type="button"
                  className="modal-close"
                  aria-label="Close"
                  onClick={closeLabelModal}
                >
                  ×
                </button>
              </div>

              <form
                className="form"
                onSubmit={saveLabel}
              >
                <label>
                  Insignia Name
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={e=>
                      setNameDraft(e.target.value)
                    }
                  />
                </label>

                <label>
                  Description
                  <textarea
                    rows={5}
                    value={descriptionDraft}
                    onChange={e=>
                      setDescriptionDraft(
                        e.target.value
                      )
                    }
                  />
                </label>

                <div className="uniform-insignia-modal-footer">
                  <div className="button-row">
                    <button
                      type="submit"
                      className="primary"
                      disabled={saving}
                    >
                      {labelModal==='add'?
                        'Add Label':
                        'Save'}
                    </button>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={closeLabelModal}
                    >
                      Cancel
                    </button>
                  </div>

                  {labelModal==='edit'&&
                    <button
                      type="button"
                      className="uniform-insignia-delete-button"
                      aria-label="Delete label"
                      disabled={saving}
                      onClick={deleteLabel}
                    >
                      −
                    </button>
                  }
                </div>

                {error&&
                  <p className="error">{error}</p>
                }
              </form>
            </div>
          </div>
        }
      </section>
    </div>
  </Page>
}

function ImgSlot({src}:{src?:string}){
  return <img
    className="uniform-img"
    src={src||'/images/uniform/placeholder.png'}
    alt="Uniform guide"
  />;
}

function MemberInfo({me}:{me:any}){
  const [rows,setRows]=useState<any[]>([]);
  const [edit,setEdit]=useState<any|null>(null);
  const [adding,setAdding]=useState(false);
  const [accountLink,setAccountLink]=useState<any|null>(null);
  const [msg,setMsg]=useState('');
  const [error,setError]=useState('');
  const [memberTab,setMemberTab]=useState<'members'|'families'|'patrols'>('members');

  const canEdit=
    !!me?.permissions?.includes('MIE');

  const canInvite=
    !!me?.permissions?.includes('INV');

  const canDelete=
    !!me?.permissions?.includes('MDEL');

  const load=async()=>{
    try{
      const x=await api('/admin/members');
      setRows(x.members||[]);
    }catch(e:any){
      setError(e.message);
    }
  };

  useEffect(()=>{
    load();
  },[]);

  const accountStatus=(x:any)=>{
    if(x.archived)
      return 'Archived';

    if(x.active)
      return 'Active';

    if(x.invite_expires_at)
      return 'Link Pending';

    return 'No Account';
  };

  const address=(x:any)=>{
    const street=
      String(x.street||'').trim();

    const town=
      String(x.town||'').trim();

    const zip=
      String(x.zip||'').trim();

    const line1=
      street?
        `${street},`:
        '';

    const line2=[
      town?
        `${town},`:
        '',
      zip
    ]
      .filter(Boolean)
      .join(' NY ');

    return <>
      {line1&&
        <div>{line1}</div>
      }

      {line2&&
        <div>
          {town?`${town}, NY`:''}
          {town&&zip?' ':''}
          {zip}
        </div>
      }
    </>;
  };

  const today=new Date();
  const todayString=
    `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  
  const thirtyDays=new Date(today);
  thirtyDays.setDate(thirtyDays.getDate()+30);
  
  const thirtyDaysString=
    `${thirtyDays.getFullYear()}-${String(thirtyDays.getMonth()+1).padStart(2,'0')}-${String(thirtyDays.getDate()).padStart(2,'0')}`;
  
  const expirationStyle=(date:any)=>{
    if(!date)
      return undefined;
  
    return date<=todayString?
      {color:'#CE1126'}:
      undefined;
  };
  
  const sytExpirationStyle=(date:any)=>{
    if(!date)
      return undefined;
  
    if(date<=todayString)
      return {color:'#CE1126'};
  
    if(date<=thirtyDaysString)
      return {color:'#C49A00'};
  
    return undefined;
  };

  const dobStyle=(dob:any)=>{
    if(!dob)
      return undefined;
  
    const birth=new Date(dob+'T00:00:00');
    const today=new Date();
  
    let age=today.getFullYear()-birth.getFullYear();
  
    const birthdayPassed=
      today.getMonth()>birth.getMonth()||
      (
        today.getMonth()===birth.getMonth()&&
        today.getDate()>=birth.getDate()
      );
  
    if(!birthdayPassed)
      age--;
  
    if(age>=20)
      return {color:'#CE1126'};
  
    if(age>=18)
      return {color:'#C49A00'};
  
    return undefined;
  };
  
  const nameCell=(x:any)=>{
    return <>
      <div>{x.first_name||''}</div>
      <div>{x.middle_name||''}</div>
      <div>{x.last_name||''}</div>
    </>;
  };

  const positions=(x:any)=>{
    return (
      x.position_names||[]
    ).join(', ');
  };

  const emergencyContacts=(x:any)=>{
    const contacts=
      x.emergency_contacts||[];

    return <div className="emergency-contact-cell">
      {contacts.map((p:any,i:number)=>
        <div
          className="emergency-contact"
          key={p.id||i}
        >
          <div>{p.first_name}</div>
          <small>
            {p.phone||''}
          </small>
        </div>
      )}

      {contacts.length===1&&
        <div className="emergency-contact empty"/>
      }
    </div>;
  };

const createLink=async(x:any)=>{
  try{
    const r=await post(
      '/admin/invite/'+x.id,
      {}
    );

    setAccountLink({
      username:r.username,
      url:
        window.location.origin+
        '/claim/'+
        encodeURIComponent(r.token),
      mode:r.mode,
      person:x
    });
  }catch(e:any){
    setMsg(e.message);
    setTimeout(
      ()=>setMsg(''),
      2200
    );
  }
};

const sendAccountLinkEmail=()=>{
  if(!accountLink)
    return;

  const person=
    accountLink.person||{};

  const first=String(
    person.first_name||''
  ).trim();

  const last=String(
    person.last_name||''
  ).trim();

  const creatorFirst=String(
    me?.person?.first_name||''
  ).trim();

  const creatorLast=String(
    me?.person?.last_name||''
  ).trim();

  const action=
    accountLink.mode==='reset'?
      'reset your password':
      'create your account';

  const subject=
    accountLink.mode==='reset'?
      '[Troop 690] Reset Password':
      '[Troop 690] Create Account';

  const body=
    `${first} ${last},

Please see the following link to ${action} on troop690.org:

${accountLink.url}

Yours in Scouting,
${creatorFirst} ${creatorLast}
Troop 690`;

  const youthCC=
    !person.adult?
      (person.emergency_contacts||[])
        .map((p:any)=>
          String(p.email||'').trim()
        )
        .filter(Boolean):
      [];

  const to=String(
    person.email||''
  ).trim();

  const params=[
    `subject=${encodeURIComponent(subject)}`,
    `body=${encodeURIComponent(body)}`
  ];

  if(youthCC.length){
    params.unshift(
      `cc=${encodeURIComponent(
        youthCC.join(',')
      )}`
    );
  }

  window.location.href=
    `mailto:${encodeURIComponent(to)}?`+
    params.join('&');
};

  const renderAccount=(x:any)=>{
    return <>
      <div>{accountStatus(x)}</div>

      {x.username&&
        !x.archived&&
        <small>
          {x.username}
        </small>
      }
    </>;
  };

  const renderOptions=(x:any)=>{
    return <div className="admin-action-row">
      {canEdit&&
        <button
          className="admin-action-button"
          onClick={()=>setEdit(x)}
        >
          Edit
        </button>
      }

      {canInvite&&
       !x.archived&&
       <button
          className="admin-action-button"
          onClick={()=>
            createLink(x)
          }
        >
          {x.active?
            'Link':
            'Link'
          }
        </button>
      }

      {canDelete&&
        <button
          className="admin-action-button"
          onClick={async()=>{
            if(!confirm(
              'Are you sure you want to delete this member? This will also delete the associated account and cannot be undone.'
            ))
              return;

            try{
              await api(
                '/admin/members/'+x.id,
                {method:'DELETE'}
              );

              await load();

              setMsg('Deleted');
              setTimeout(
                ()=>setMsg(''),
                1800
              );
            }catch(e:any){
              setMsg(e.message);
              setTimeout(
                ()=>setMsg(''),
                2200
              );
            }
          }}
        >
          Delete
        </button>
      }
    </div>;
  };

  const youth=
    rows.filter(
      x=>!Number(x.archived)&&!Number(x.adult)
    );

  const adults=
    rows.filter(
      x=>
        !Number(x.archived)&&
        Number(x.adult)&&
        !Number(x.adult_leader)
    );

  const leaders=
    rows.filter(
      x=>
        !Number(x.archived)&&
        Number(x.adult)&&
        Number(x.adult_leader)
    );

  const archived=
    rows.filter(
      x=>
        Number(x.archived)&&
        Number(x.eagle_scout_archive)
    );

  const youthTable=(
    <div className="member-table-wrap">
      <table className="member-table">
        <thead>
          <tr>
            <th>First</th>
            <th>Middle</th>
            <th>Last</th>
            <th>Suffix</th>
            <th>Gender</th>
            <th>DOB</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Address</th>
            <th>Rank</th>
            <th>Join</th>
            <th>Pack</th>
            <th>Patrol</th>
            <th>ID</th>
            <th>Registration</th>
            <th>Position</th>
            <th>OA</th>
            <th>Emergency Contacts</th>
            <th>Account</th>
            <th>Options</th>
          </tr>
        </thead>

        <tbody>
          {youth.map(x=>
            <tr key={x.id}>
              <td>{x.first_name||''}</td>
              <td>{x.middle_name||''}</td>
              <td>{x.last_name||''}</td>
              <td>{x.suffix||''}</td>
              <td>{x.gender||''}</td>
              <td style={dobStyle(x.dob)}>
                {x.dob||''}
              </td>
              <td>{x.phone||''}</td>
              <td>{x.email||''}</td>
              <td className="member-address-cell">
                {address(x)}
              </td>
              <td>{x.rank||''}</td>
              <td>{x.join_date||''}</td>
              <td>{x.cub_scout_pack||''}</td>
              <td>{x.patrol||''}</td>
              <td>{x.scouting_membership_id||''}</td>
              <td style={expirationStyle(x.registration_expiration)}>
                {x.registration_expiration||''}
              </td>
              <td className="member-position-cell">
                <div className="member-position-content">
                  {positions(x)}
                </div>
              </td>
              <td>
                {x.oa_member?'Yes':''}
              </td>
              <td>
                {emergencyContacts(x)}
              </td>
              <td>
                {renderAccount(x)}
              </td>
              <td>
                {renderOptions(x)}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>);

  const adultTable=(
    <div className="member-table-wrap">
      <table className="member-table">
        <thead>
          <tr>
            <th>First</th>
            <th>Middle</th>
            <th>Last</th>
            <th>Suffix</th>
            <th>Gender</th>
            <th>DOB</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Address</th>
            <th>Account</th>
            <th>Options</th>
          </tr>
        </thead>

        <tbody>
          {adults.map(x=>
            <tr key={x.id}>
              <td>{x.first_name||''}</td>
              <td>{x.middle_name||''}</td>
              <td>{x.last_name||''}</td>
              <td>{x.suffix||''}</td>
              <td>{x.gender||''}</td>
              <td>{x.dob||''}</td>
              <td>{x.phone||''}</td>
              <td>{x.email||''}</td>
              <td className="member-address-cell">
                {address(x)}
              </td>
              <td>{renderAccount(x)}</td>
              <td>{renderOptions(x)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>);

  const leaderTable=(
    <div className="member-table-wrap">
      <table className="member-table">
        <thead>
          <tr>
            <th>Prefix</th>
            <th>First</th>
            <th>Middle</th>
            <th>Last</th>
            <th>Suffix</th>
            <th>Gender</th>
            <th>DOB</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Address</th>
            <th>Rank</th>
            <th>Join</th>
            <th>ID</th>
            <th>Registration</th>
            <th>SYT</th>
            <th>Position</th>
            <th>OA</th>
            <th>Account</th>
            <th>Options</th>
          </tr>
        </thead>

        <tbody>
          {leaders.map(x=>
            <tr key={x.id}>
              <td>{x.prefix||''}</td>
              <td>{x.first_name||''}</td>
              <td>{x.middle_name||''}</td>
              <td>{x.last_name||''}</td>
              <td>{x.suffix||''}</td>
              <td>{x.gender||''}</td>
              <td>{x.dob||''}</td>
              <td>{x.phone||''}</td>
              <td>{x.email||''}</td>
              <td className="member-address-cell">
                {address(x)}
              </td>
              <td>{x.rank||''}</td>
              <td>{x.join_date||''}</td>
              <td>{x.scouting_membership_id||''}</td>
              <td style={expirationStyle(x.registration_expiration)}>
                {x.registration_expiration||''}
              </td>
              
              <td style={sytExpirationStyle(x.syt_expiration)}>
                {x.syt_expiration||''}
              </td>
              <td className="member-position-cell">
                <div className="member-position-content">
                  {positions(x)}
                </div>
              </td>
              <td>
                {x.oa_member?'Yes':''}
              </td>
              <td>{renderAccount(x)}</td>
              <td>{renderOptions(x)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>);

  const archiveTable=(
    <div className="member-table-wrap">
      <table className="member-table">
        <thead>
          <tr>
            <th>First</th>
            <th>Middle</th>
            <th>Last</th>
            <th>Suffix</th>
            <th>Gender</th>
            <th>DOB</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Address</th>
            <th>Rank</th>
            <th>Join</th>
            <th>OA</th>
            <th>Options</th>
          </tr>
        </thead>

        <tbody>
          {archived.map(x=>
            <tr key={x.id}>
              <td>{x.first_name||''}</td>
              <td>{x.middle_name||''}</td>
              <td>{x.last_name||''}</td>
              <td>{x.suffix||''}</td>
              <td>{x.gender||''}</td>
              <td>{x.dob||''}</td>
              <td>{x.phone||''}</td>
              <td>{x.email||''}</td>
              <td className="member-address-cell">
                {address(x)}
              </td>
              <td>{x.rank||''}</td>
              <td>{x.join_date||''}</td>
              <td>
                {x.oa_member?'Yes':''}
              </td>
              <td>{renderOptions(x)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>);

  return <Page
    title="Member Info"
    actions={
      <div className="button-row">
        {canEdit&&
          <button
            className="primary"
            onClick={()=>{
              setError('');
              setAdding(true);
            }}
          >
            Add Person
          </button>
        }

        <button
          type="button"
          className="button"
          onClick={async()=>{
            try{
              const r=await fetch(
                '/api/admin/quick-text.csv',
                {credentials:'include'}
              );

              if(!r.ok){
                const text=await r.text();
                throw new Error(
                  text||`HTTP ${r.status}`
                );
              }

              const blob=await r.blob();
              const url=URL.createObjectURL(blob);
              const a=document.createElement('a');

              a.href=url;
              a.download='troop690-quick-text.csv';
              document.body.appendChild(a);
              a.click();
              a.remove();

              URL.revokeObjectURL(url);
            }catch(e:any){
              setMsg(e.message);
              setTimeout(
                ()=>setMsg(''),
                2200
              );
            }
          }}
        >
          Quick Text
        </button>

        <button
          type="button"
          className="button"
          onClick={async()=>{
            try{
              const r=await fetch(
                '/api/admin/emergency-contacts.csv',
                {credentials:'include'}
              );

              if(!r.ok){
                const text=await r.text();
                throw new Error(
                  text||`HTTP ${r.status}`
                );
              }

              const blob=await r.blob();
              const url=URL.createObjectURL(blob);
              const a=document.createElement('a');

              a.href=url;
              a.download=
                'troop690-emergency-contacts.csv';

              document.body.appendChild(a);
              a.click();
              a.remove();

              URL.revokeObjectURL(url);
            }catch(e:any){
              setMsg(e.message);
              setTimeout(
                ()=>setMsg(''),
                2200
              );
            }
          }}
        >
          Emergency Contacts
        </button>
      </div>
    }
  >
    {error&&
      <p className="error">{error}</p>
    }

    <div className="member-info-tabs">
      <button
        type="button"
        className={memberTab==='members'?'active':''}
        onClick={()=>setMemberTab('members')}
      >
        Members
      </button>

      <button
        type="button"
        className={memberTab==='families'?'active':''}
        onClick={()=>setMemberTab('families')}
      >
        Families
      </button>

      <button
        type="button"
        className={memberTab==='patrols'?'active':''}
        onClick={()=>setMemberTab('patrols')}
      >
        Patrols
      </button>
    </div>

    {memberTab==='members'?
      <>
        <section>
          <h2>Youth ({youth.length})</h2>
          {youthTable}
        </section>

        <section>
          <h2>Adults ({adults.length})</h2>
          {adultTable}
        </section>

        <section>
          <h2>Adult Leaders ({leaders.length})</h2>
          {leaderTable}
        </section>

        <section>
          <h2>Archived Eagle Scouts ({archived.length})</h2>
          {archiveTable}
        </section>
      </>:
      memberTab==='families'?
        <Families canEdit={canEdit}/>:
        <Patrols canEdit={canEdit}/>
    }

    {(edit||adding)&&
      <MemberEditor
        value={adding?null:edit}
        onClose={()=>{
          setEdit(null);
          setAdding(false);
        }}
        onSaved={()=>{
          setEdit(null);
          setAdding(false);

          setMsg('Saved');
          setTimeout(
            ()=>setMsg(''),
            1800
          );

          load();
        }}
      />
    }

{accountLink&&
  <div
    className="modal-backdrop"
    onMouseDown={e=>{
      if(e.target===e.currentTarget)
        setAccountLink(null);
    }}
  >
    <div
      className="modal-card account-link-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-link-modal-title"
    >
      <div className="modal-header">
        <h2 id="account-link-modal-title">
          {accountLink.mode==='reset'?
            'Reset Password':
            'Account Link'
          }
        </h2>

        <button
          type="button"
          className="modal-close"
          aria-label="Close"
          onClick={()=>
            setAccountLink(null)
          }
        >
          ×
        </button>
      </div>

      <p className="account-link-modal-description">
        {accountLink.mode==='reset'?
          'Use this link to let the member reset password.':
          'Use this link to let the member create account.'
        }
      </p>

      <div className="account-link-modal-fields">
        <label>
          Username
          <input
            value={accountLink.username}
            readOnly
          />
        </label>

        <label>
          Account Link
          <input
            value={accountLink.url}
            readOnly
          />
        </label>
      </div>

      <div className="button-row account-link-modal-actions">
        <button
          className="primary"
          type="button"
          onClick={async()=>{
            try{
              await navigator.clipboard.writeText(
                accountLink.url
              );

              setMsg('Link copied');
              setTimeout(
                ()=>setMsg(''),
                1800
              );
            }catch{
              setMsg(
                'Unable to copy the link. You can select it manually.'
              );

              setTimeout(
                ()=>setMsg(''),
                2200
              );
            }
          }}
        >
          Copy Link
        </button>

        <button
          type="button"
          onClick={sendAccountLinkEmail}
        >
          Send
        </button>

        <button
          type="button"
          onClick={()=>
            setAccountLink(null)
          }
        >
          Close
        </button>
      </div>
    </div>
  </div>
}

    {msg&&
      <div className="toast">
        {msg}
      </div>
    }
  </Page>
}

function Families({canEdit}:{canEdit:boolean}){
  const [data,setData]=useState<any>({
    unassigned:[],
    individuals:[],
    families:[]
  });

  const [dragged,setDragged]=useState<number|null>(null);
  const [error,setError]=useState('');

  const load=async()=>{
    try{
      const r=await api('/admin/families');
      setData(r);
    }catch(e:any){
      setError(e.message);
    }
  };

  useEffect(()=>{
    load();
  },[]);

  const assign=async(
    personId:number,
    familyId:number|null,
    individual:boolean
  )=>{
    try{
      const r=await post(
        '/admin/families/assign',
        {
          personId,
          familyId,
          individual
        }
      );

      setData(r);
      setDragged(null);
      setError('');
    }catch(e:any){
      setError(e.message);
    }
  };

  const newFamily=async()=>{
    try{
      const r=await post(
        '/admin/families',
        {}
      );

      setData(r);
      setError('');
    }catch(e:any){
      setError(e.message);
    }
  };

  const renameFamily=async(family:any)=>{
    const next=prompt(
      'Family name',
      family.name||''
    );

    if(next===null)
      return;

    const name=next.trim();

    if(!name||name===family.name)
      return;

    try{
      const r=await put(
        '/admin/families/'+family.id,
        {name}
      );

      setData(r);
      setError('');
    }catch(e:any){
      setError(e.message);
    }
  };

  const beginDrag=(e:any,id:number)=>{
    if(!canEdit)
      return;

    e.dataTransfer.effectAllowed='move';

    e.dataTransfer.setData(
      'text/plain',
      String(id)
    );

    setDragged(id);
  };

  const dropPerson=async(
    e:any,
    familyId:number|null,
    individual:boolean
  )=>{
    e.preventDefault();

    if(!canEdit)
      return;

    const id=Number(
      e.dataTransfer.getData('text/plain')
    );

    if(!Number.isInteger(id))
      return;

    await assign(
      id,
      familyId,
      individual
    );
  };

  const memberType=(p:any)=>
    Number(p.adult_leader)?
      'LEADER':
      Number(p.adult)?
        'ADULT':
        'YOUTH';

  const memberRow=(p:any)=>
    <tr key={p.id}>
      <td>
        <span
          className={
            canEdit?
              'family-drag-handle':
              'family-drag-handle disabled'
          }
          draggable={canEdit}
          onDragStart={e=>
            beginDrag(
              e,
              Number(p.id)
            )
          }
          onDragEnd={()=>
            setDragged(null)
          }
        >
          ☰
        </span>
        {p.first_name||''}
      </td>

      <td>{p.middle_name||''}</td>
      <td>{p.last_name||''}</td>
      <td>{memberType(p)}</td>
    </tr>;

  const memberTable=(
    people:any[],
    familyId:number|null,
    individual:boolean
  )=>
    <div
      className="family-table-wrap"
      onDragOver={e=>{
        if(canEdit)
          e.preventDefault();
      }}
      onDrop={e=>
        dropPerson(
          e,
          familyId,
          individual
        )
      }
    >
      <table className="family-member-table">
        <thead>
          <tr>
            <th>First</th>
            <th>Middle</th>
            <th>Last</th>
            <th>Type</th>
          </tr>
        </thead>

        <tbody>
          {people.map(memberRow)}
        </tbody>
      </table>
    </div>;

  return <div
    className={
      dragged!==null?
        'families-page is-dragging':
        'families-page'
    }
  >
    {error&&
      <p className="error">{error}</p>
    }

    <section className="family-section family-drop-section">
      <h2>Unassigned Members</h2>

      {memberTable(
        data.unassigned||[],
        null,
        false
      )}
    </section>

    <section className="family-section family-drop-section">
      <h2>Individual Members</h2>

      {memberTable(
        data.individuals||[],
        null,
        true
      )}
    </section>

    {canEdit&&
      <button
        type="button"
        className="new-family-placeholder"
        onClick={newFamily}
      >
        + New Family
      </button>
    }

    {(data.families||[]).map((family:any)=>
      <section
        className="family-section family-drop-section"
        key={family.id}
      >
        <div className="family-section-head">
          <h2>
            {family.name||'New Family'}
          </h2>

          {canEdit&&
            <button
              type="button"
              className="family-edit-button"
              title="Rename family"
              onClick={()=>
                renameFamily(family)
              }
            >
              ✎
            </button>
          }
        </div>

        {memberTable(
          family.members||[],
          Number(family.id),
          false
        )}
      </section>
    )}
  </div>;
}

const patrolPosition=(x:any)=>{
  const names=x.position_names||[];

  return names.filter(
    (p:string)=>
      p==='Senior Patrol Leader'||
      p==='Assistant Senior Patrol Leader'||
      p==='Patrol Leader'||
      p==='Assistant Patrol Leader'
  ).join(', ');
};

const patrolPriority=(x:any)=>{
  const names=x.position_names||[];

  if(names.includes('Patrol Leader'))
    return 0;

  if(names.includes('Assistant Patrol Leader'))
    return 1;

  return 2;
};

function patrolSort(a:any,b:any){
  return patrolPriority(a)-patrolPriority(b)||
    String(a.last_name||'').localeCompare(
      String(b.last_name||'')
    )||
    String(a.first_name||'').localeCompare(
      String(b.first_name||'')
    )||
    String(a.middle_name||'').localeCompare(
      String(b.middle_name||'')
    );
}

function Patrols({canEdit}:{canEdit:boolean}){
  const [data,setData]=useState<any>({
    unassigned:[],
    individuals:[],
    patrols:[]
  });

  const [dragged,setDragged]=useState<number|null>(null);
  const [error,setError]=useState('');
  const [renameId,setRenameId]=useState<number|null>(null);
  const [renameValue,setRenameValue]=useState('');

  const load=async()=>{
    try{
      const r=await api('/admin/patrols');

      setData(r);
      setError('');
    }catch(e:any){
      setError(e.message);
    }
  };

  useEffect(()=>{
    load();
  },[]);

  const move=async(
    personId:number,
    target:string
  )=>{
    try{
      const r=await post(
        '/admin/patrols/move',
        {
          personId,
          target
        }
      );

      setData(r);
      setDragged(null);
      setError('');
    }catch(e:any){
      setError(e.message);
      setDragged(null);
    }
  };

  const createPatrol=async()=>{
    try{
      const r=await post(
        '/admin/patrols',
        {}
      );

      setData(r);
      setError('');
    }catch(e:any){
      setError(e.message);
    }
  };

  const beginDrag=(e:any,id:number)=>{
    if(!canEdit)
      return;

    e.dataTransfer.effectAllowed='move';

    e.dataTransfer.setData(
      'text/plain',
      String(id)
    );

    setDragged(id);
  };

  const drop=async(
    e:any,
    target:string
  )=>{
    e.preventDefault();

    if(!canEdit)
      return;

    const id=Number(
      e.dataTransfer.getData(
        'text/plain'
      )
    );

    if(!Number.isInteger(id))
      return;

    await move(id,target);
  };

  const startRename=(p:any)=>{
    setRenameId(Number(p.id));
    setRenameValue(String(p.name||''));
  };

  const saveRename=async(id:number)=>{
    const name=renameValue.trim();

    if(!name)
      return;

    try{
      const r=await put(
        '/admin/patrols/'+id,
        {name}
      );

      setData(r);
      setRenameId(null);
      setRenameValue('');
      setError('');
    }catch(e:any){
      setError(e.message);
    }
  };

  const table=(
    members:any[],
    target:string
  )=>{
    const sortedMembers=[
      ...members
    ].sort(patrolSort);

    return (
      <div
        className="family-table-wrap"
        onDragOver={e=>{
          if(canEdit&&dragged!==null)
            e.preventDefault();
        }}
        onDrop={e=>
          drop(
            e,
            target
          )
        }
      >
        <table className="family-member-table patrol-member-table">
          <thead>
            <tr>
              <th>First</th>
              <th>Middle</th>
              <th>Last</th>
              <th>Rank</th>
              <th>Position</th>
            </tr>
          </thead>

          <tbody>
            {sortedMembers.map((p:any)=>
              <tr key={p.id}>
                <td>
                  <span
                    className={
                      canEdit?
                        'family-drag-handle':
                        'family-drag-handle disabled'
                    }
                    draggable={canEdit}
                    onDragStart={e=>
                      beginDrag(
                        e,
                        Number(p.id)
                      )
                    }
                    onDragEnd={()=>
                      setDragged(null)
                    }
                  >
                    ☰
                  </span>

                  {p.first_name||''}
                </td>

                <td>{p.middle_name||''}</td>
                <td>{p.last_name||''}</td>
                <td>{p.rank||''}</td>
                <td>{patrolPosition(p)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div
      className={
        dragged!==null?
          'families-page is-dragging':
          'families-page'
      }
    >
      {error&&
        <p className="error">{error}</p>
      }

      <section className="family-section family-drop-section">
        <h2>Unassigned Youth</h2>

        {table(
          data.unassigned||[],
          'unassigned'
        )}
      </section>

      <section className="family-section family-drop-section">
        <h2>Individual Youth</h2>

        {table(
          data.individuals||[],
          'individual'
        )}
      </section>

      {canEdit&&
        <button
          type="button"
          className="new-family-placeholder"
          onClick={createPatrol}
        >
          + New Patrol
        </button>
      }

      {(data.patrols||[]).map((p:any)=>
        <section
          className="family-section family-drop-section"
          key={p.id}
        >
          <div className="family-section-head">
            {renameId===Number(p.id)?
              <>
                <input
                  value={renameValue}
                  onChange={e=>
                    setRenameValue(
                      e.target.value
                    )
                  }
                  onKeyDown={e=>{
                    if(e.key==='Enter')
                      saveRename(
                        Number(p.id)
                      );

                    if(e.key==='Escape'){
                      setRenameId(null);
                      setRenameValue('');
                    }
                  }}
                  autoFocus
                />

                <button
                  type="button"
                  className="family-edit-button"
                  onClick={()=>
                    saveRename(
                      Number(p.id)
                    )
                  }
                >
                  Save
                </button>
              </>:
              <>
                <h2>{p.name}</h2>

                {canEdit&&
                  <button
                    type="button"
                    className="family-edit-button"
                    title="Rename patrol"
                    onClick={()=>
                      startRename(p)
                    }
                  >
                    ✎
                  </button>
                }
              </>
            }
          </div>

          {table(
            p.members||[],
            String(p.id)
          )}
        </section>
      )}
    </div>
  );
}

function MemberEditor({
  value,
  onClose,
  onSaved
}:{
  value:any|null,
  onClose:()=>void,
  onSaved:()=>void
}){
  const isNew=!value?.id;

  const isArchivedEagle=
    !!value?.eagle_scout_archive&&
    !!value?.archived;

  const empty={
    prefix:'',
    first_name:'',
    middle_name:'',
    last_name:'',
    suffix:'',
    gender:'Male',
    adult:false,
    adult_leader:false,
    rank:'',
    dob:'',
    phone:'',
    email:'',
    street:'',
    town:'',
    zip:'',
    join_date:'',
    cub_scout_pack:'',
    patrol:'',
    scouting_membership_id:'',
    registration_expiration:'',
    syt_expiration:'',
    email_default_opt_out:false,
    oa_member:false,
    eagle_scout_archive:false,
    archived:false,
    position_ids:[]
  };

  const [x,setX]=useState({
    ...empty,
    ...(value||{})
  });

  const [positions,setPositions]=useState<any[]>([]);
  const [err,setErr]=useState('');

  useEffect(()=>{
    api('/admin/member-positions')
      .then(r=>setPositions(r.positions||[]))
      .catch((e:any)=>setErr(e.message));
  },[]);

  const togglePosition=(id:number)=>{
    setX((v:any)=>({
      ...v,
      position_ids:
        v.position_ids.includes(id)?
          v.position_ids.filter(
            (x:number)=>x!==id
          ):
          [...v.position_ids,id]
    }));
  };

  const setAdult=(checked:boolean)=>{
    if(!checked){
      setX((v:any)=>({
        ...v,
        adult:false,
        adult_leader:false,
        rank:'',
        cub_scout_pack:'',
        patrol:'',
        position_ids:[]
      }));

      return;
    }

    setX((v:any)=>({
      ...v,
      adult:true,
      adult_leader:false,
      rank:
        v.rank==='Eagle Scout'?
          v.rank:
          '',
      cub_scout_pack:'',
      patrol:'',
      position_ids:[]
    }));
  };

  const setAdultLeader=(checked:boolean)=>{
    setX((v:any)=>({
      ...v,
      adult_leader:checked,
      position_ids:[]
    }));
  };

  const youthRanks=[
    'Scout',
    'Tenderfoot',
    'Second Class',
    'First Class',
    'Star',
    'Life',
    'Eagle Scout'
  ];

  const adultRanks=[
    'Eagle Scout'
  ];

  const availablePositions=positions.filter(
    (p:any)=>
      x.adult?
        x.adult_leader?
          p.category==='adult':
          false:
        p.category==='youth'
  );

  const formatPhone=(value:string)=>{
    const digits=value.replace(/\D/g,'').slice(0,10);
  
    if(!digits)
      return '';
  
    if(digits.length<=3)
      return `(${digits}`;
  
    if(digits.length<=6)
      return `(${digits.slice(0,3)}) ${digits.slice(3)}`;
  
    return `(${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6)}`;
  };
  
  return <div className="modal">
    <form
      className="modal-card form member-editor"
      onSubmit={async e=>{
        e.preventDefault();

        if(
          !String(x.first_name||'').trim()||
          !String(x.last_name||'').trim()
        ){
          setErr(
            'First name and last name are required.'
          );
          return;
        }

        if(x.adult_leader&&!x.adult){
          setErr(
            'Adult Leader requires Adult.'
          );
          return;
        }

        if(
          x.adult &&
          x.rank &&
          x.rank!=='Eagle Scout'
        ){
          setErr(
            'Adults may only have Eagle Scout as a rank.'
          );
          return;
        }

        if(
          !isNew &&
          x.eagle_scout_archive &&
          !value?.eagle_scout_archive
        ){
          const confirmed=confirm(
            'Are you sure you want to move this member to the Eagle Scout Archive?'
          );

          if(!confirmed)
            return;
        }

        try{
          if(isNew){
            await post(
              '/admin/members',
              x
            );
          }else{
            await put(
              '/admin/members/'+x.id,
              x
            );
          }

          onSaved();
        }catch(e:any){
          setErr(e.message)
        }
      }}
    >
      <h2>
        {isNew?'Add Person':'Edit Member'}
      </h2>

      {!isArchivedEagle&&
      <div className="member-form-card">
        <div className="member-check-grid">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={!!x.adult}
                onChange={e=>
                  setAdult(
                    e.target.checked
                  )
                }
              />
              Adult
            </label>

          {!!x.adult&&!isArchivedEagle&&
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={!!x.adult_leader}
                onChange={e=>
                  setAdultLeader(
                    e.target.checked
                  )
                }
              />
              Adult Leader
            </label>
          }
        </div>
      </div>
      }

      <div className="member-form-card">
        <div className="member-name-grid">
          {!!x.adult && !!x.adult_leader &&
            <label>
              Prefix
              <select
                value={x.prefix||''}
                onChange={e=>
                  setX({
                    ...x,
                    prefix:e.target.value
                  })
                }
              >
                <option value=""></option>
                <option value="Rev.">Rev.</option>
                <option value="Rev. Msgr.">Rev. Msgr.</option>
              </select>
            </label>
          }

          <label>
            First Name
            <input
              value={x.first_name||''}
              onChange={e=>
                setX({
                  ...x,
                  first_name:e.target.value
                })
              }
              required
            />
          </label>

          <label>
            Middle Name
            <input
              value={x.middle_name||''}
              onChange={e=>
                setX({
                  ...x,
                  middle_name:e.target.value
                })
              }
            />
          </label>

          <label>
            Last Name
            <input
              value={x.last_name||''}
              onChange={e=>
                setX({
                  ...x,
                  last_name:e.target.value
                })
              }
              required
            />
          </label>

          <label>
            Suffix
            <select
              value={x.suffix||''}
              onChange={e=>
                setX({
                  ...x,
                  suffix:e.target.value
                })
              }
            >
              <option value=""></option>
              <option value="Jr.">Jr.</option>
              <option value="Sr.">Sr.</option>
              <option value="I">I</option>
              <option value="II">II</option>
              <option value="III">III</option>
              <option value="IV">IV</option>
              <option value="V">V</option>
              <option value="VI">VI</option>
              <option value="VII">VII</option>
              <option value="VIII">VIII</option>
              <option value="IX">IX</option>
              <option value="X">X</option>
            </select>
          </label>
        </div>
      </div>

      <div className="member-form-card">
        <div className="member-info-grid">
          <label>
            Gender
            <select
              value={x.gender||''}
              onChange={e=>
                setX({
                  ...x,
                  gender:e.target.value
                })
              }
            >
              <option value=""></option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </label>

          <label>
            Date of Birth
            <input
              type="date"
              value={x.dob||''}
              onChange={e=>
                setX({
                  ...x,
                  dob:e.target.value
                })
              }
            />
          </label>

          <label>
            Phone
            <input
              type="tel"
              inputMode="numeric"
              maxLength={14}
              value={formatPhone(x.phone||'')}
              onChange={e=>
                setX({
                  ...x,
                  phone:formatPhone(e.target.value)
                })
              }
            />
          </label>

          <label>
            Email
            <input
              type="email"
              value={x.email||''}
              onChange={e=>
                setX({
                  ...x,
                  email:e.target.value
                })
              }
            />
          </label>
        </div>
      </div>

      <div className="member-form-card">
        <div className="member-address-grid">
          <label>
            Street Address
            <input
              value={x.street||''}
              onChange={e=>
                setX({
                  ...x,
                  street:e.target.value
                })
              }
            />
          </label>

          <label>
            Town
            <input
              value={x.town||''}
              onChange={e=>
                setX({
                  ...x,
                  town:e.target.value
                })
              }
            />
          </label>

          <label>
            ZIP Code
            <input
              value={x.zip||''}
              onChange={e=>
                setX({
                  ...x,
                  zip:e.target.value
                })
              }
            />
          </label>
        </div>
      </div>

      {!x.adult || x.adult_leader || isArchivedEagle ? (
      <div className="member-form-card">
        <div className="member-scouting-grid">
          <label>
            Rank
            <select
              value={x.rank||''}
              onChange={e=>
                setX({
                  ...x,
                  rank:e.target.value
                })
              }
            >
              <option value=""></option>

              {(x.adult?
                adultRanks:
                youthRanks
              ).map(r=>
                <option
                  key={r}
                  value={r}
                >
                  {r}
                </option>
              )}
            </select>
          </label>

          <label>
            Join Date
            <input
              type="date"
              value={x.join_date||''}
              onChange={e=>
                setX({
                  ...x,
                  join_date:e.target.value
                })
              }
            />
          </label>

          {(!x.adult || isArchivedEagle)&&
            <label>
              Cub Scout Pack
              <input
                value={x.cub_scout_pack||''}
                onChange={e=>
                  setX({
                    ...x,
                    cub_scout_pack:e.target.value
                  })
                }
              />
            </label>
          }

          {!isArchivedEagle&&
            <label>
              Scouting Membership ID
            <input
              value={x.scouting_membership_id||''}
              onChange={e=>
                setX({
                  ...x,
                  scouting_membership_id:
                    e.target.value
                })
              }
            />
            </label>
          }

          {!isArchivedEagle&&
            <label>
              Registration Expiration
            <input
              type="date"
              value={x.registration_expiration||''}
              onChange={e=>
                setX({
                  ...x,
                  registration_expiration:
                    e.target.value
                })
              }
            />
            </label>
          }

          {!!x.adult && !!x.adult_leader &&
  <label>
    SYT Expiration
    <input
      type="date"
      value={x.syt_expiration||''}
      onChange={e=>
        setX({
          ...x,
          syt_expiration:e.target.value
        })
      }
    />
  </label>
}
        </div>
      </div>
      ) : null}

      {availablePositions.length>0&&
        <div className="member-form-card">
          <div className="member-position-list">
            {availablePositions.map(p=>
              <label
                key={p.id}
                className="checkbox-label"
              >
                <input
                  type="checkbox"
                  checked={x.position_ids.includes(
                    Number(p.id)
                  )}
                  disabled={
                    p.code==='ADMIN'&&
                    Number(x.id)===Number(x.site_administrator_id)
                  }
                  onChange={()=>
                    togglePosition(
                      Number(p.id)
                    )
                  }
                />
                {p.name}
              </label>
            )}
          </div>
        </div>
      }

      <div className="member-form-card">
        <div className="member-check-grid">
          {!isArchivedEagle&&
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={!!x.email_default_opt_out}
                onChange={e=>
                  setX({
                    ...x,
                    email_default_opt_out:
                      e.target.checked
                  })
                }
              />
              Email Default Opt-Out
            </label>
          }

          {(!x.adult || x.adult_leader || isArchivedEagle) &&
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={!!x.oa_member}
                onChange={e=>
                  setX({
                    ...x,
                    oa_member:e.target.checked
                  })
                }
              />
              Order of the Arrow Member
            </label>
          }
          {(!isNew&&
            (!x.adult || x.adult_leader || isArchivedEagle)
          )&&
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={!!x.eagle_scout_archive}
              onChange={e=>
                setX({
                  ...x,
                  eagle_scout_archive:
                    e.target.checked
                })
              }
            />
            Eagle Scout Archive
          </label>
        }
        </div>
      </div>

      {err&&
        <p className="error">{err}</p>
      }

      <div className="button-row">
        <button className="primary">
          {isNew?'Add Person':'Save'}
        </button>

        <button
          type="button"
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </form>
  </div>
}

function Email(){
  const [rows,setRows]=useState<any[]>([]);
  const [announcements,setAnnouncements]=useState<any[]>([]);
  const [events,setEvents]=useState<any[]>([]);
  const [selected,setSelected]=useState<Record<number,boolean>>({});
  const [selectedAnnouncements,setSelectedAnnouncements]=useState<Record<number,boolean>>({});
  const [selectedEvents,setSelectedEvents]=useState<Record<number,boolean>>({});
  const [newsletterSending,setNewsletterSending]=useState(false);

  useEffect(()=>{
Promise.all([
  api('/admin/email-members'),
  api('/home')
])
      .then(([memberData,homeData])=>{
        setRows(
          memberData.members||[]
        );

        const next:any={};

        for(const member of memberData.members||[]){
          const hasEmail=
            String(member.email||'').trim()!=='';

          const active=
            !Number(member.archived);

          const optedOut=
            Number(member.email_default_opt_out)===1;

          if(
            hasEmail&&
            active
          ){
            next[Number(member.id)]=!optedOut;
          }
        }

        setSelected(next);

        setAnnouncements(
          homeData.announcements||[]
        );

        setEvents(
          homeData.events||[]
        );

const nextAnnouncements:any={};

for(
  const announcement of
  homeData.announcements||[]
){
  nextAnnouncements[
    Number(announcement.id)
  ]=true;
}

setSelectedAnnouncements(
  nextAnnouncements
);

const nextEvents:any={};

const now=
  Date.now();

const oneMonthFromNow=
  new Date();

oneMonthFromNow.setMonth(
  oneMonthFromNow.getMonth()+1
);

for(
  const event of
  homeData.events||[]
){
  const start=
    new Date(
      event.start_at
    ).getTime();

  if(
    Number.isFinite(start)&&
    start>now&&
    start<oneMonthFromNow.getTime()
  ){
    nextEvents[
      Number(event.id)
    ]=true;
  }
}

setSelectedEvents(
  nextEvents
);
      })
      .catch(()=>{
        setRows([]);
        setAnnouncements([]);
        setEvents([]);
        setSelected({});
        setSelectedAnnouncements({});
        setSelectedEvents({});
        setNewsletterSending(false);
      });
  },[]);

  const hasEmail=(x:any)=>{
    return String(
      x.email||''
    ).trim()!=='';
  };

  const isOptedOut=(x:any)=>{
    return Number(
      x.email_default_opt_out
    )===1;
  };

  const isScoutmaster=(x:any)=>{
    return (
      Array.isArray(x.position_names)&&
      x.position_names.some(
        (name:string)=>
          String(name||'')
            .trim()
            .toLowerCase()==='scoutmaster'
      )
    );
  };

  const displayMessageName=(x:any)=>{
    const middle=
      String(x.middle_name||'')
        .trim();

    const middleInitial=
      middle?
        (
          middle
            .charAt(0)
            .toUpperCase()+
          '.'
        ):
        '';

    return [
      x.prefix,
      x.first_name,
      middleInitial,
      x.last_name,
      x.suffix
    ]
      .map(
        (value:any)=>
          String(value||'').trim()
      )
      .filter(Boolean)
      .join(' ');
  };

  const suffixRank=(value:any)=>{
    const suffix=
      String(value||'')
        .trim()
        .toUpperCase();

    if(suffix==='SR.')
      return 0;

    if(suffix==='JR.')
      return 1;

    const roman:any={
      I:2,
      II:3,
      III:4,
      IV:5,
      V:6,
      VI:7,
      VII:8,
      VIII:9,
      IX:10,
      X:11
    };

    return (
      roman[suffix]??
      100
    );
  };

  const sortMembers=(list:any[])=>{
    return [...list].sort(
      (a:any,b:any)=>
        String(a.last_name||'')
          .localeCompare(
            String(b.last_name||'')
          )||
        String(a.first_name||'')
          .localeCompare(
            String(b.first_name||'')
          )||
        suffixRank(a.suffix)-
          suffixRank(b.suffix)||
        String(a.middle_name||'')
          .localeCompare(
            String(b.middle_name||'')
          )||
        Number(a.id)-
          Number(b.id)
    );
  };

  const memberRows=
    rows.filter(
      (x:any)=>
        !Number(x.archived)&&
        hasEmail(x)
    );

  const youthRows=
    sortMembers(
      memberRows.filter(
        (x:any)=>
          !Number(x.adult)&&
          !isOptedOut(x)
      )
    );

  const adultRows=
    sortMembers(
      memberRows.filter(
        (x:any)=>
          Number(x.adult)===1&&
          !Number(x.adult_leader)&&
          !isOptedOut(x)
      )
    );

  const adultLeaderRows=
    sortMembers(
      memberRows.filter(
        (x:any)=>
          Number(x.adult)===1&&
          Number(x.adult_leader)===1&&
          !isScoutmaster(x)&&
          !isOptedOut(x)
      )
    );

  const optedOutRows=
    sortMembers(
      memberRows.filter(
        (x:any)=>
          isOptedOut(x)
      )
    );

  const setGroupSelected=(
    list:any[],
    checked:boolean
  )=>{
    setSelected(previous=>{
      const next={
        ...previous
      };

      for(const member of list){
        next[
          Number(member.id)
        ]=checked;
      }

      return next;
    });
  };

  const allSelected=(list:any[])=>{
    return (
      list.length>0&&
      list.every(
        (member:any)=>
          !!selected[Number(member.id)]
      )
    );
  };

  const scoutmasterEmail=
    rows.find(
      (x:any)=>
        !Number(x.archived)&&
        hasEmail(x)&&
        isScoutmaster(x)
    )?.email||'';

  const messageEmails=
    memberRows
      .filter(
        (member:any)=>
          !!selected[Number(member.id)]&&
          !isScoutmaster(member)
      )
      .map(
        (member:any)=>
          String(member.email||'').trim()
      )
      .filter(Boolean);

  const createMessageHref=()=>{
    const params:string[]=[];

    if(scoutmasterEmail){
      params.push(
        `cc=${encodeURIComponent(
          scoutmasterEmail
        )}`
      );
    }

    if(messageEmails.length){
      params.push(
        `bcc=${encodeURIComponent(
          messageEmails.join(',')
        )}`
      );
    }

    return 'mailto:?'+params.join('&');
  };

  const newsletterEvents=
    events
      .filter((event:any)=>{
        const start=
          new Date(event.start_at).getTime();

        const now=
          Date.now();

        const end=
          new Date();

        end.setMonth(
          end.getMonth()+1
        );

        return (
          Number.isFinite(start)&&
          start>now&&
          start<end.getTime()
        );
      })
      .sort(
        (a:any,b:any)=>
          new Date(a.start_at).getTime()-
          new Date(b.start_at).getTime()
      );

  const formatNewsletterDate=(event:any)=>{
    const date=
      new Date(
        event.start_at
      ).toLocaleDateString(
        'en-US',
        {
          month:'long',
          day:'numeric',
          year:'numeric'
        }
      );

    if(Number(event.all_day))
      return `${date} · All Day`;

    const start=
      new Date(
        event.start_at
      ).toLocaleTimeString(
        'en-US',
        {
          hour:'numeric',
          minute:'2-digit'
        }
      );

    const end=
      event.end_at?
        new Date(
          event.end_at
        ).toLocaleTimeString(
          'en-US',
          {
            hour:'numeric',
            minute:'2-digit'
          }
        ):
        '';

    return end?
      `${date} · ${start}–${end}`:
      `${date} · ${start}`;
  };

  const formatNewsletterTableDate=(event:any)=>{
    return new Date(
      event.start_at
    ).toLocaleDateString(
      'en-US',
      {
        month:'numeric',
        day:'numeric'
      }
    );
  };

    const newsletterEventColor=(type:string)=>{
    switch(
      String(type||'Other')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g,'-')
    ){
      case 'ceremony':
        return '#d6a800';

      case 'court-of-honor':
        return '#b42323';

      case 'fundraiser':
        return '#6fa35c';

      case 'mass':
        return '#7b4aa8';

      case 'meeting':
        return '#336fa8';

      case 'service':
        return '#d06b92';

      case 'summer-camp':
        return '#356b3b';

      case 'trip':
        return '#7a5635';

      default:
        return '#222222';
    }
  };

  const formatNewsletterEventDateTime=(event:any)=>{
    const start=
      new Date(event.start_at);

    const end=
      event.end_at?
        new Date(event.end_at):
        start;

    const dateKey=(value:Date)=>
      value.toLocaleDateString(
        'en-US',
        {
          year:'numeric',
          month:'numeric',
          day:'numeric'
        }
      );

    const datePart=(value:Date)=>
      value.toLocaleDateString(
        'en-US',
        {
          month:'long',
          day:'numeric'
        }
      );

    let dateText;

    if(
      dateKey(start)===
      dateKey(end)
    ){
      dateText=
        datePart(start);
    }else if(
      start.getMonth()===
      end.getMonth()&&
      start.getFullYear()===
      end.getFullYear()
    ){
      dateText=
        `${datePart(start)}–${end.getDate()}`;
    }else{
      dateText=
        `${datePart(start)}–${datePart(end)}`;
    }

    if(Number(event.all_day))
      return `${dateText} • All Day`;

    const startTime=
      start.toLocaleTimeString(
        'en-US',
        {
          hour:'numeric',
          minute:'2-digit'
        }
      );

    const endTime=
      event.end_at?
        end.toLocaleTimeString(
          'en-US',
          {
            hour:'numeric',
            minute:'2-digit'
          }
        ):
        '';

    return endTime?
      `${dateText} • ${startTime}–${endTime}`:
      `${dateText} • ${startTime}`;
  };

  const newsletterEventUrl=(event:any)=>{
    return new URL(
      `/calendar/${encodeURIComponent(
        String(event.id)
      )}`,
      window.location.origin
    ).href;
  };

  const selectedNewsletterAnnouncements=
    announcements.filter(
      (announcement:any)=>
        !!selectedAnnouncements[
          Number(announcement.id)
        ]
    );

  const selectedNewsletterEvents=
    newsletterEvents.filter(
      (event:any)=>
        !!selectedEvents[
          Number(event.id)
        ]
    );

  const newsletterHtmlEscape=(value:any)=>{
    return String(value??'')
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;')
      .replace(/'/g,'&#39;');
  };

  const newsletterHtmlText=(value:any)=>{
    return newsletterHtmlEscape(value)
      .replace(/\r?\n/g,'<br>');
  };
  
const newsletterText=[
  'Troop 690 Newsletter',
  '',
  'Announcements',
  '',
  ...(
    selectedNewsletterAnnouncements.length?
      selectedNewsletterAnnouncements.flatMap(
        (announcement:any)=>[
          String(
            announcement.title||''
          ).trim(),
          String(
            announcement.body||''
          ).trim(),
          ''
        ]
      ):
      ['No current announcements.','']
  ),
  'Upcoming Events',
  '',
  ...(
    selectedNewsletterEvents.length?
selectedNewsletterEvents.flatMap(
  (event:any)=>[
    String(
      event.title||''
    ).trim(),

    formatNewsletterEventDateTime(
      event
    ),

    String(
      event.location_name||''
    ).trim(),

    ''
  ]
):
      ['No upcoming events in the next month.']
  )
].join('\n');

const newsletterHtml=`
<!doctype html>
<html>
  <body
    style="
      margin:0;
      padding:0;
      background:#FFFFFF;
      color:#1A1A1A;
      font-family:'IBM Plex Sans',Arial,sans-serif;
      line-height:1.5;
    "
  >
    <table
      role="presentation"
      width="100%"
      cellspacing="0"
      cellpadding="0"
      border="0"
      style="background:#FFFFFF;"
    >
      <tr>
        <td
          align="center"
          style="
            padding:24px 12px 32px;
          "
        >
          <table
            role="presentation"
            width="100%"
            cellspacing="0"
            cellpadding="0"
            border="0"
            style="
              max-width:640px;
              width:100%;
              margin:0 auto;
              background:#FFFFFF;
            "
          >
            <tr>
              <td
                style="
                  padding:0 0 26px;
                  color:#003F87;
                  font-family:'Roboto Slab',Georgia,serif;
                  font-size:26px;
                  font-weight:700;
                  line-height:1.2;
                "
              >
                Troop 690 Newsletter
              </td>
            </tr>

            <tr>
              <td
                style="
                  padding:0 0 10px;
                "
              >
                <table
                  role="presentation"
                  cellspacing="0"
                  cellpadding="0"
                  border="0"
                >
                  <tr>
                    <td
                      style="
                        width:4px;
                        background:#CE1126;
                        font-size:0;
                        line-height:0;
                      "
                    >
                      &nbsp;
                    </td>

                    <td
                      style="
                        padding-left:12px;
                        color:#003F87;
                        font-family:'Roboto Slab',Georgia,serif;
                        font-size:21px;
                        font-weight:700;
                        line-height:1.25;
                      "
                    >
                      Announcements
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td
                style="
                  padding:0 0 26px;
                "
              >
                ${
                  selectedNewsletterAnnouncements.length?
                    selectedNewsletterAnnouncements.map(
                      (announcement:any)=>`
                        <table
                          role="presentation"
                          width="100%"
                          cellspacing="0"
                          cellpadding="0"
                          border="0"
                          style="
                            margin:0 0 14px;
                            border:1px solid #E5E5E5;
                            background:#F9F9F9;
                          "
                        >
                          <tr>
                            <td
                              style="
                                padding:12px 14px 4px;
                                color:#003F87;
                                font-family:'Roboto Slab',Georgia,serif;
                                font-size:17px;
                                font-weight:600;
                              "
                            >
                              ${newsletterHtmlEscape(
                                announcement.title
                              )}
                            </td>
                          </tr>

                          <tr>
                            <td
                              style="
                                padding:4px 14px 12px;
                                color:#1A1A1A;
                                font-family:'IBM Plex Sans',Arial,sans-serif;
                                font-size:15px;
                                line-height:1.55;
                              "
                            >
                              ${newsletterHtmlText(
                                announcement.body||''
                              )}
                            </td>
                          </tr>
                        </table>
                      `
                    ).join(''):
                    `
                      <div
                        style="
                          color:#515354;
                          font-size:15px;
                        "
                      >
                        No current announcements.
                      </div>
                    `
                }
              </td>
            </tr>

            <tr>
              <td
                style="
                  padding:0 0 10px;
                "
              >
                <table
                  role="presentation"
                  cellspacing="0"
                  cellpadding="0"
                  border="0"
                >
                  <tr>
                    <td
                      style="
                        width:4px;
                        background:#CE1126;
                        font-size:0;
                        line-height:0;
                      "
                    >
                      &nbsp;
                    </td>

                    <td
                      style="
                        padding-left:12px;
                        color:#003F87;
                        font-family:'Roboto Slab',Georgia,serif;
                        font-size:21px;
                        font-weight:700;
                        line-height:1.25;
                      "
                    >
                      Upcoming Events
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td
                style="
                  padding:0;
                "
              >
${
  selectedNewsletterEvents.length?
    selectedNewsletterEvents.map(
      (event:any)=>{
        const eventColor=
          newsletterEventColor(
            event.event_type
          );

        const eventUrl=
          newsletterEventUrl(
            event
          );

        const location=
          String(
            event.location_name||''
          ).trim();

        return `
          <a
            href="${eventUrl}"
            style="
              display:block;
              margin:0 0 12px;
              padding:12px 14px;
              border:1px solid #E5E5E5;
              border-left:4px solid ${eventColor};
              background:#FFFFFF;
              color:#1A1A1A;
              text-decoration:none;
            "
          >
            <div
              style="
                margin:0;
                color:${eventColor};
                font-family:'IBM Plex Sans',Arial,sans-serif;
                font-size:17px;
                font-weight:700;
                line-height:1.35;
              "
            >
              ${newsletterHtmlEscape(
                event.title
              )}
            </div>

            <div
              style="
                margin:4px 0 0;
                color:#515354;
                font-family:'IBM Plex Sans',Arial,sans-serif;
                font-size:14px;
                font-weight:500;
                line-height:1.4;
              "
            >
              ${newsletterHtmlEscape(
                formatNewsletterEventDateTime(
                  event
                )
              )}
            </div>

            ${
              location?
                `
                  <div
                    style="
                      margin:5px 0 0;
                      color:#515354;
                      font-family:'IBM Plex Sans',Arial,sans-serif;
                      font-size:14px;
                      font-style:italic;
                      line-height:1.4;
                    "
                  >
                    ${newsletterHtmlEscape(
                      location
                    )}
                  </div>
                `:
                ''
            }
          </a>
        `;
      }
    ).join(''):
    `
      <div
        style="
          color:#515354;
          font-family:'IBM Plex Sans',Arial,sans-serif;
          font-size:15px;
        "
      >
        No upcoming events in the next month.
      </div>
    `
}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

  const memberTable=(
    title:string,
    list:any[],
    includeSelectAll:boolean
  )=>
    <section className="email-message-group">
      <h3>{title}</h3>

      <div className="email-message-table-wrap">
        <table className="email-message-table">
          <thead>
            <tr>
              <th>
                {includeSelectAll?
                  <input
                    type="checkbox"
                    checked={allSelected(list)}
                    onChange={e=>
                      setGroupSelected(
                        list,
                        e.target.checked
                      )
                    }
                    aria-label={`Select all ${title}`}
                  />:
                  'Include'
                }
              </th>

              <th>Name</th>
            </tr>
          </thead>

          <tbody>
            {list.map((member:any)=>
              <tr key={member.id}>
                <td>
                  <input
                    type="checkbox"
                    checked={
                      !!selected[
                        Number(member.id)
                      ]
                    }
                    onChange={e=>
                      setSelected({
                        ...selected,
                        [Number(member.id)]:
                          e.target.checked
                      })
                    }
                    aria-label={
                      `Include ${displayMessageName(member)}`
                    }
                  />
                </td>

                <td>
                  {displayMessageName(member)}
                </td>
              </tr>
            )}

            {!list.length&&
              <tr>
                <td
                  colSpan={2}
                  className="email-message-empty"
                >
                  No members to display.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>;

  return <Page title="Email">
    <section>
      <h2>Select Members</h2>

      <div className="email-message-list-grid">
        {memberTable(
          'Youth',
          youthRows,
          true
        )}

        {memberTable(
          'Adults',
          adultRows,
          true
        )}

        {memberTable(
          'Adult Leaders',
          adultLeaderRows,
          true
        )}

        {memberTable(
          'Opted Out',
          optedOutRows,
          false
        )}
      </div>
    </section>

    <section>
      <h2>Message List</h2>

      <a
        className="primary button email-create-button"
        href={createMessageHref()}
      >
        Create
      </a>
    </section>

    <section className="email-newsletter-section">
      <h2>Troop Newsletter</h2>

      <div className="email-newsletter-grid">
        <div className="email-newsletter-table-section">
          <h3>Announcements</h3>

          <div className="email-message-table-wrap">
            <table className="email-message-table">
<thead>
  <tr>
    <th>
      <input
        type="checkbox"
        checked={
          announcements.length>0&&
          announcements.every(
            (announcement:any)=>
              !!selectedAnnouncements[
                Number(announcement.id)
              ]
          )
        }
        onChange={e=>{
          const next:any={};

          for(const announcement of announcements){
            next[
              Number(announcement.id)
            ]=e.target.checked;
          }

          setSelectedAnnouncements(next);
        }}
        aria-label="Select all announcements"
      />
    </th>

    <th>Title</th>
  </tr>
</thead>

              <tbody>
                {announcements.map(
                  (announcement:any)=>
<tr key={announcement.id}>
  <td>
    <input
      type="checkbox"
      checked={
        !!selectedAnnouncements[
          Number(announcement.id)
        ]
      }
      onChange={e=>
        setSelectedAnnouncements({
          ...selectedAnnouncements,
          [Number(announcement.id)]:
            e.target.checked
        })
      }
      aria-label={
        `Include ${announcement.title}`
      }
    />
  </td>

  <td>
    {announcement.title}
  </td>
</tr>
                )}

                {!announcements.length&&
                  <tr>
<td
  colSpan={2}
  className="email-message-empty"
>
                      No current announcements.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <div className="email-newsletter-table-section">
          <h3>Upcoming Events</h3>

          <div className="email-message-table-wrap">
            <table className="email-message-table email-newsletter-events-table">
<thead>
  <tr>
    <th>
      <input
        type="checkbox"
        checked={
          newsletterEvents.length>0&&
          newsletterEvents.every(
            (event:any)=>
              !!selectedEvents[
                Number(event.id)
              ]
          )
        }
        onChange={e=>{
          const next:any={};

          for(const event of newsletterEvents){
            next[
              Number(event.id)
            ]=e.target.checked;
          }

          setSelectedEvents(next);
        }}
        aria-label="Select all upcoming events"
      />
    </th>

    <th>Date</th>
    <th>Title</th>
  </tr>
</thead>

              <tbody>
                {newsletterEvents.map(
                  (event:any)=>
<tr key={event.id}>
  <td>
    <input
      type="checkbox"
      checked={
        !!selectedEvents[
          Number(event.id)
        ]
      }
      onChange={e=>
        setSelectedEvents({
          ...selectedEvents,
          [Number(event.id)]:
            e.target.checked
        })
      }
      aria-label={
        `Include ${event.title}`
      }
    />
  </td>

<td>
  {formatNewsletterTableDate(event)}
</td>

  <td>
    {event.title}
  </td>
</tr>
                )}

                {!newsletterEvents.length&&
                  <tr>
                    <td
                      colSpan={3}
                      className="email-message-empty"
                    >
                      No upcoming events in the next month.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <button
        type="button"
        className="primary"
        disabled={newsletterSending}
onClick={async()=>{
  if(
    newsletterSending
  )
    return;

  if(
    !window.confirm(
      "Are you sure you want to send this newsletter? You may want to make sure one hasn't been sent already."
    )
  )
    return;

  setNewsletterSending(true);

  try{
    await post(
      '/admin/email/test-newsletter',
      {
        html:newsletterHtml,
        text:newsletterText
      }
    );

    window.alert(
      'Test newsletter sent to ryan@ryannicol.com.'
    );
  }catch(error:any){
    window.alert(
      String(
        error?.message||
        'The test newsletter could not be sent.'
      )
    );
  }finally{
    setNewsletterSending(false);
  }
}}
      >
        {newsletterSending?'Sending…':'Send'}
      </button>
    </section>
  </Page>
}

function Administration({me}:{me:any}){
  const [accounts,setAccounts]=useState<any[]>([]);
  const [siteAdministrators,setSiteAdministrators]=useState<any[]>([]);
  const [siteAdministratorId,setSiteAdministratorId]=useState<number|null>(null);
  const [config,setConfig]=useState<any>({
    permissions:[],
    positions:[]
  });
  const [editingAccount,setEditingAccount]=useState<number|null>(null);
  const [editingPermission,setEditingPermission]=useState<number|null>(null);
  const [editingPosition,setEditingPosition]=useState<number|null>(null);
  const [newPosition,setNewPosition]=useState({
    name:'',
    category:'adult'
  });
  const [newPermission,setNewPermission]=useState({
    name:'',
    code:'',
    description:''
  });
    const [msg,setMsg]=useState('');
  const [permissionTip,setPermissionTip]=useState<{
    text:string;
    x:number;
    y:number;
  }|null>(null);
  const [places,setPlaces]=useState<any[]>([]);
  const [editingPlace,setEditingPlace]=useState<number|null>(null);
  const [footerLinks,setFooterLinks]=useState({
    charteredOrganization:'',
    charteredOrganizationUrl:'',
    localCouncil:'',
    localCouncilUrl:''
  });
  const [newPlace,setNewPlace]=useState({
    name:'',
    address:''
  });

  const showPermissionTip=(
  e:React.SyntheticEvent<HTMLButtonElement>,
  text:string
)=>{
    const r=e.currentTarget.getBoundingClientRect();

    setPermissionTip({
      text,
      x:r.left+(r.width/2),
      y:r.top-10
    });
  };

  const hidePermissionTip=()=>{
    setPermissionTip(null);
  };

  const can=(p:string)=>!!me&&me.permissions?.includes(p);

  const load=async()=>{
    const p=await api('/admin/permissions');
    setConfig(p);

        if(can('ACCT')){
      const [sa,a]=await Promise.all([
        api('/admin/site-administrator'),
        api('/admin/account-logins')
      ]);
      
      if(can('EVT')){
        const p=await api('/admin/places');
      
        setPlaces(
          (p.places||[])
            .sort((x:any,y:any)=>
              `${x.name} ${x.address}`
                .localeCompare(
                  `${y.name} ${y.address}`
                )
            )
        );
      }

      setSiteAdministrators(
        (sa.administrators||[]).sort((x:any,y:any)=>
          `${x.first_name} ${x.last_name}`.localeCompare(
            `${y.first_name} ${y.last_name}`
          )
        )
      );

      setSiteAdministratorId(
        sa.siteAdministratorId==null?
          null:
          Number(sa.siteAdministratorId)
      );

      setAccounts(
        (a.accounts||[]).sort((x:any,y:any)=>
          `${x.first_name} ${x.last_name}`.localeCompare(
            `${y.first_name} ${y.last_name}`
          )
        )
      );
    }

    const footer=await api('/footer-links');

    setFooterLinks({
      charteredOrganization:
        footer.charteredOrganization||'',
      charteredOrganizationUrl:
        footer.charteredOrganizationUrl||'',
      localCouncil:
        footer.localCouncil||'',
      localCouncilUrl:
        footer.localCouncilUrl||''
    });
  };
  
  useEffect(()=>{
    load().catch(e=>setMsg(e.message))
  },[]);

  const saveFooterLinks=async()=>{
    try{
      await put(
        '/admin/footer-links',
        footerLinks
      );

      setMsg('Saved');

      setTimeout(
        ()=>setMsg(''),
        1800
      );
    }catch(e:any){
      setMsg(e.message);

      setTimeout(
        ()=>setMsg(''),
        2200
      );
    }
  };

  const savePosition=async(position:any)=>{
    await put(
      '/admin/positions/'+position.id+'/permissions',
      {
        permissionIds:position.permission_ids,
        basePositionIds:position.base_position_ids||[]
      }
    );

    setMsg('Saved');
    setTimeout(()=>setMsg(''),1800)
  };

  const togglePermission=(
    positionId:number,
    permissionId:number
  )=>{
    setConfig((d:any)=>({
      ...d,
      positions:d.positions.map((p:any)=>
        p.id===positionId?
          {
            ...p,
            permission_ids:p.permission_ids.includes(permissionId)?
              p.permission_ids.filter((id:number)=>id!==permissionId):
              [...p.permission_ids,permissionId]
          }:
          p
      )
    }))
  };

  const createPermission=async(e:React.FormEvent)=>{
    e.preventDefault();

    try{
      const r=await post('/admin/permissions',newPermission);

      setNewPermission({
        name:'',
        code:'',
        description:''
      });

      await load();

      setMsg(`Created ${r.name}`);
      setTimeout(()=>setMsg(''),1800)
    }catch(e:any){
      setMsg(e.message)
    }
  };

  const createPosition=async(e:React.FormEvent)=>{
    e.preventDefault();

    try{
      const r=await post(
        '/admin/positions',
        newPosition
      );

      setNewPosition({
        name:'',
        category:'adult'
      });

      await load();

      setMsg(`Created ${r.name}`);
      setTimeout(()=>setMsg(''),1800)
    }catch(e:any){
      setMsg(e.message);
      setTimeout(()=>setMsg(''),2200)
    }
  };

  const saveAvailablePosition=async(position:any)=>{
    try{
      await put(
        '/admin/positions/'+position.id,
        {
          name:position.name,
          category:position.category
        }
      );

      setEditingPosition(null);
      await load();

      setMsg('Saved');
      setTimeout(()=>setMsg(''),1800)
    }catch(e:any){
      setMsg(e.message);
      setTimeout(()=>setMsg(''),2200)
    }
  };

  const deleteAvailablePosition=async(id:number)=>{
    if(!confirm(
      'Are you sure you want to delete this position? This action cannot be undone.'
    ))
      return;

    try{
      const r=await fetch(
        '/api/admin/positions/'+id,
        {
          method:'DELETE',
          credentials:'include'
        }
      );

      if(!r.ok){
        const x=await r.json().catch(()=>({}));
        setMsg(x.error||'Delete failed');
        setTimeout(()=>setMsg(''),2200);
        return;
      }

      await load();

      setMsg('Deleted');
      setTimeout(()=>setMsg(''),1800)
    }catch(e:any){
      setMsg(e.message);
      setTimeout(()=>setMsg(''),2200)
    }
  };
  
  const deletePermission=async(id:number)=>{
    if(!confirm('Delete this permission?'))
      return;

    const r=await fetch(
      '/api/admin/permissions/'+id,
      {
        method:'DELETE',
        credentials:'include'
      }
    );

    if(!r.ok){
      const x=await r.json().catch(()=>({}));
      setMsg(x.error||'Delete failed');
      return
    }

    await load();

    setMsg('Deleted');
    setTimeout(()=>setMsg(''),1800)
  };

  const savePermission=async(p:any)=>{
    try{
      await put(
        '/admin/permissions/'+p.id,
        {
          name:p.name,
          description:p.description
        }
      );

      setEditingPermission(null);
      await load();

      setMsg('Saved');
      setTimeout(()=>setMsg(''),1800)
    }catch(e:any){
      setMsg(e.message)
    }
  };

const createPlace=async(
  e:React.FormEvent
)=>{
  e.preventDefault();

  try{
    const r=await post(
      '/admin/places',
      newPlace
    );

    setNewPlace({
      name:'',
      address:''
    });

    await load();

    setMsg(
      `Created ${r.place?.name||'place'}`
    );

    setTimeout(
      ()=>setMsg(''),
      1800
    );
  }catch(e:any){
    setMsg(e.message);
    setTimeout(
      ()=>setMsg(''),
      2200
    );
  }
};

const savePlace=async(
  place:any
)=>{
  try{
    await put(
      '/admin/places/'+place.id,
      {
        name:place.name,
        address:place.address
      }
    );

    setEditingPlace(null);
    await load();

    setMsg('Saved');

    setTimeout(
      ()=>setMsg(''),
      1800
    );
  }catch(e:any){
    setMsg(e.message);

    setTimeout(
      ()=>setMsg(''),
      2200
    );
  }
};

const deletePlace=async(
  id:number
)=>{
  if(!confirm(
    'Are you sure you want to delete this place? This will not change any existing events.'
  ))
    return;

  try{
    const r=await fetch(
      '/api/admin/places/'+id,
      {
        method:'DELETE',
        credentials:'include'
      }
    );

    if(!r.ok){
      const x=await r.json().catch(()=>({}));

      setMsg(
        x.error||'Delete failed'
      );

      setTimeout(
        ()=>setMsg(''),
        2200
      );

      return;
    }

    await load();

    setMsg('Deleted');

    setTimeout(
      ()=>setMsg(''),
      1800
    );
  }catch(e:any){
    setMsg(e.message);

    setTimeout(
      ()=>setMsg(''),
      2200
    );
  }
};
  
  return <Page title="Administration">

        {can('ACCT')&&
      <section>
        <h2>Site Administrator</h2>

        <div className="site-admin-card">
          <label>
            Site Administrator
            <select
              value={siteAdministratorId??''}
              onChange={async e=>{
                try{
                  const personId=Number(e.target.value);

                  await put(
                    '/admin/site-administrator',
                    {personId}
                  );

                  setSiteAdministratorId(personId);

                  setMsg('Saved');
                  setTimeout(
                    ()=>setMsg(''),
                    1800
                  );
                }catch(e:any){
                  setMsg(e.message);
                  setTimeout(
                    ()=>setMsg(''),
                    2200
                  );
                }
              }}
            >
              {siteAdministrators.map(x=>
                <option
                  key={x.id}
                  value={x.id}
                >
                  {x.first_name} {x.last_name}
                </option>
              )}
            </select>
          </label>
        </div>
      </section>
    }

        {can('ACCT')&&
      <section>
        <h2>Account Logins</h2>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Options</th>
              </tr>
            </thead>

            <tbody>
              {accounts.map(x=>
                <tr key={x.id}>
                  <td>
                    <b>{x.first_name} {x.last_name}</b>
                  </td>

                  <td>
                    {editingAccount===x.id?
                      <div className="admin-inline-edit">
                        <input
                          value={x.username}
                          onChange={e=>
                            setAccounts(
                              accounts.map(a=>
                                a.id===x.id?
                                  {...a,username:e.target.value}:
                                  a
                              )
                            )
                          }
                        />

                        <button
                          className="primary admin-action-button"
                          onClick={async()=>{
                            try{
                              await put(
                                '/admin/account-logins/'+x.id,
                                {username:x.username}
                              );

                              setEditingAccount(null);
                              await load();

                              setMsg('Saved');
                              setTimeout(()=>setMsg(''),1800)
                            }catch(e:any){
                              setMsg(e.message)
                            }
                          }}
                        >
                          Save
                        </button>
                      </div>
                    :
                      x.username
                    }
                  </td>

                  <td>
                    <div className="admin-action-row">
                      <button
                        className="admin-action-button"
                        onClick={()=>
                          setEditingAccount(
                            editingAccount===x.id?null:x.id
                          )
                        }
                      >
                        Edit
                      </button>

                      <button
                        className="admin-action-button"
                        onClick={async()=>{
                          if(!confirm(
                            'Are you sure you want to delete this login? This action cannot be undone.'
                          ))
                            return;

                          try{
                            const r=await fetch(
                              '/api/admin/account-logins/'+x.id,
                              {
                                method:'DELETE',
                                credentials:'include'
                              }
                            );

                            if(!r.ok){
                              const data=await r.json().catch(()=>({}));
                              setMsg(data.error||'Delete failed');
                              setTimeout(()=>setMsg(''),2200);
                              return;
                            }

                            await load();

                            setMsg('Deleted');
                            setTimeout(()=>setMsg(''),1800)
                          }catch(e:any){
                            setMsg(e.message);
                            setTimeout(()=>setMsg(''),2200)
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    }

{can('EVT')&&
  <section>
    <h2>Manage Places</h2>

    <form
      className="manage-place-form"
      onSubmit={createPlace}
    >
      <label>
        Place Name
        <input
          value={newPlace.name}
          onChange={e=>
            setNewPlace({
              ...newPlace,
              name:e.target.value
            })
          }
          required
        />
      </label>

      <label>
        Address
        <input
          value={newPlace.address}
          onChange={e=>
            setNewPlace({
              ...newPlace,
              address:e.target.value
            })
          }
          required
        />
      </label>

      <button
        className="primary admin-action-button"
        type="submit"
      >
        Add Place
      </button>
    </form>

    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Place Name</th>
            <th>Address</th>
            <th>Options</th>
          </tr>
        </thead>

        <tbody>
          {places.map((place:any)=>
            <tr key={place.id}>
              <td>
                {editingPlace===place.id?
                  <input
                    value={place.name}
                    onChange={e=>
                      setPlaces(
                        places.map(x=>
                          x.id===place.id?
                            {
                              ...x,
                              name:e.target.value
                            }:
                            x
                        )
                      )
                    }
                  />
                  :
                  <b>{place.name}</b>
                }
              </td>

              <td>
                {editingPlace===place.id?
                  <input
                    value={place.address}
                    onChange={e=>
                      setPlaces(
                        places.map(x=>
                          x.id===place.id?
                            {
                              ...x,
                              address:e.target.value
                            }:
                            x
                        )
                      )
                    }
                  />
                  :
                  place.address
                }
              </td>

              <td>
                <div className="admin-action-row">
                  {editingPlace===place.id?
                    <>
                      <button
                        type="button"
                        className="primary admin-action-button"
                        onClick={()=>
                          savePlace(place)
                        }
                      >
                        Save
                      </button>

                      <button
                        type="button"
                        className="admin-action-button"
                        onClick={()=>{
                          setEditingPlace(null);
                          load().catch(e=>
                            setMsg(e.message)
                          );
                        }}
                      >
                        Cancel
                      </button>
                    </>
                    :
                    <>
                      <button
                        type="button"
                        className="admin-action-button"
                        onClick={()=>
                          setEditingPlace(place.id)
                        }
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="admin-action-button"
                        onClick={()=>
                          deletePlace(place.id)
                        }
                      >
                        Delete
                      </button>
                    </>
                  }
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </section>
}
    
      {can('PMAP')&&
      <section>
        <h2>Position-to-Permission Mapping</h2>

        <div className="permission-grid-wrap">
          <table className="permission-grid">
            <thead>
              <tr>
                <th>Position</th>

                {['GUEST','YOUTH','ADULT','ADULTL','ADMIN'].map(code=>{
                  const role=config.positions.find(
                    (p:any)=>p.code===code
                  );

                  return <th key={code}>
                    <button
                      type="button"
                      className="permission-code"
                      title={
                        role?.name||
                        code
                      }
                    >
                      {code}
                    </button>
                  </th>
                })}

                {config.permissions.map((p:any)=>
                  <th key={p.id}>
                    <button
                      type="button"
                      className="permission-code"
                      onMouseEnter={e=>{
                        const r=e.currentTarget.getBoundingClientRect();

                        setPermissionTip({
                          text:p.description||p.name,
                          x:r.left+r.width/2,
                          y:r.top-10
                        });
                      }}
                      onMouseLeave={()=>
                        setPermissionTip(null)
                      }
                      onFocus={e=>{
                        const r=e.currentTarget.getBoundingClientRect();

                        setPermissionTip({
                          text:p.description||p.name,
                          x:r.left+r.width/2,
                          y:r.top-10
                        });
                      }}
                      onBlur={()=>
                        setPermissionTip(null)
                      }
                    >
                      {p.code}
                    </button>
                  </th>
                )}

                <th>Options</th>
              </tr>
            </thead>

            <tbody>
              {config.positions.map((p:any)=>{
                const roleCodes=['GUEST','YOUTH','ADULT','ADULTL','ADMIN'];

                const selectedBases=(
                  p.base_position_ids||[]
                );

                const inherited=new Set<number>();

                const addInherited=(roleId:number)=>{
                  const role=config.positions.find(
                    (x:any)=>x.id===roleId
                  );

                  if(!role)return;

                  for(const id of role.permission_ids||[]){
                    inherited.add(Number(id));
                  }

                  for(const baseId of role.base_position_ids||[]){
                    addInherited(Number(baseId));
                  }
                };

                for(const baseId of selectedBases){
                  addInherited(Number(baseId));
                }

                const administratorSelected=
                  p.base_position_ids?.some((id:number)=>
                    config.positions.find(
                      (x:any)=>x.id===id
                    )?.code==='ADMIN'
                  );

                const effective=new Set<number>(
                  administratorSelected?
                    config.permissions.map((x:any)=>Number(x.id)):
                    [
                      ...(p.permission_ids||[]),
                      ...Array.from(inherited)
                    ]
                );

                const updateBase=(roleId:number)=>{
                  const current=[
                    ...(p.base_position_ids||[])
                  ];

                  const exists=current.includes(roleId);

                  const next=exists?
                    current.filter(
                      (id:number)=>id!==roleId
                    ):
                    [...current,roleId];

                  setConfig((d:any)=>({
                    ...d,
                    positions:d.positions.map((x:any)=>
                      x.id===p.id?
                        {
                          ...x,
                          base_position_ids:next
                        }:
                        x
                    )
                  }));
                };

                const toggleDirect=(permissionId:number)=>{
                  if(inherited.has(permissionId)||
                     administratorSelected)
                    return;

                  setConfig((d:any)=>({
                    ...d,
                    positions:d.positions.map((x:any)=>
                      x.id===p.id?
                        {
                          ...x,
                          permission_ids:
                            x.permission_ids.includes(permissionId)?
                              x.permission_ids.filter(
                                (id:number)=>id!==permissionId
                              ):
                              [
                                ...x.permission_ids,
                                permissionId
                              ]
                        }:
                        x
                    )
                  }));
                };

                const roleDisabled=(code:string)=>{
                  if(p.code==='ADMIN')
                    return true;

                  if(p.code==='GUEST')
                    return true;

                  if(p.code==='YOUTH')
                    return ['YOUTH','ADULT','ADULTL','ADMIN'].includes(code);

                  if(p.code==='ADULT')
                    return ['ADULT','ADULTL','ADMIN'].includes(code);

                  if(p.code==='ADULTL')
                    return ['ADULTL','ADMIN'].includes(code);

                  return false;
                };

                const roleChecked=(code:string)=>{
                  if(p.code===code)
                    return true;

                  if(p.code==='ADMIN')
                    return code==='ADMIN';

                  return selectedBases.some(
                    (id:number)=>
                      config.positions.find(
                        (x:any)=>x.id===id
                      )?.code===code
                  );
                };

                return <tr key={p.id}>
                  <th>{p.name}</th>

                  {roleCodes.map(code=>{
                    const role=config.positions.find(
                      (x:any)=>x.code===code
                    );

                    const disabled=roleDisabled(code);

                    return <td
                      key={code}
                      className={
                        disabled?
                          'permission-locked':
                          ''
                      }
                    >
                      <input
                        type="checkbox"
                        checked={roleChecked(code)}
                        disabled={disabled}
                        aria-label={`${p.name}: ${role?.name||code}`}
                        onChange={()=>{
                          if(role)
                            updateBase(role.id)
                        }}
                      />
                    </td>
                  })}

                  {config.permissions.map((perm:any)=>{
                    const locked=
                      inherited.has(Number(perm.id))||
                      administratorSelected||
                      p.code==='ADMIN';

                    return <td
                      key={perm.id}
                      className={
                        locked?
                          'permission-locked':
                          ''
                      }
                    >
                      <input
                        type="checkbox"
                        checked={effective.has(Number(perm.id))}
                        disabled={locked}
                        aria-label={`${p.name}: ${perm.name}`}
                        onChange={()=>
                          toggleDirect(Number(perm.id))
                        }
                      />
                    </td>
                  })}

                  <td>
                    <button
                      className="admin-action-button"
                      onClick={async()=>{
                        await savePosition({
                          ...p,
                          permission_ids:p.permission_ids,
                          base_position_ids:
                            p.base_position_ids||[]
                        })
                      }}
                    >
                      Save
                    </button>
                  </td>
                </tr>
              })}
            </tbody>
          </table>
        </div>

        {permissionTip&&
          <div
            className="permission-tooltip-popup"
            style={{
              left:permissionTip.x,
              top:permissionTip.y
            }}
          >
            <span className="permission-tooltip-arrow"/>
            {permissionTip.text}
          </div>
        }
      </section>
    }

    {can('POS')&&
      <section>
        <h2>Available Positions</h2>

        <form
          className="form"
          onSubmit={createPosition}
          style={{
            marginBottom:'16px'
          }}
        >
          <div className="admin-inline-edit">
            <input
              value={newPosition.name}
              placeholder="Position Name"
              onChange={e=>
                setNewPosition({
                  ...newPosition,
                  name:e.target.value
                })
              }
              required
            />

            <select
              value={newPosition.category}
              onChange={e=>
                setNewPosition({
                  ...newPosition,
                  category:e.target.value
                })
              }
            >
              <option value="adult">Adult</option>
              <option value="youth">Youth</option>
            </select>

            <button
              className="primary admin-action-button"
              type="submit"
            >
              Add
            </button>
          </div>
        </form>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Options</th>
              </tr>
            </thead>

            <tbody>
              {config.positions.map((p:any)=>
                <tr key={p.id}>
                  <td>
                    {editingPosition===p.id?
                      <input
                        value={p.name}
                        onChange={e=>
                          setConfig((d:any)=>({
                            ...d,
                            positions:d.positions.map((x:any)=>
                              x.id===p.id?
                                {
                                  ...x,
                                  name:e.target.value
                                }:
                                x
                            )
                          }))
                        }
                      />
                      :
                      <b>{p.name}</b>
                    }
                  </td>

                  <td>
                    {editingPosition===p.id?
                      <select
                        value={p.category}
                        onChange={e=>
                          setConfig((d:any)=>({
                            ...d,
                            positions:d.positions.map((x:any)=>
                              x.id===p.id?
                                {
                                  ...x,
                                  category:e.target.value
                                }:
                                x
                            )
                          }))
                        }
                      >
                        <option value="adult">Adult</option>
                        <option value="youth">Youth</option>
                      </select>
                      :
                      (
                        p.category==='youth'?
                          'Youth':
                          p.category==='adult'?
                            'Adult':
                            'Other'
                      )
                    }
                  </td>

                  <td>
                    {Number(p.system)?
                      <span className="muted">
                        Built-in
                      </span>
                      :
                      <div className="admin-action-row">
                        {editingPosition===p.id?
                          <>
                            <button
                              className="primary admin-action-button"
                              onClick={()=>
                                saveAvailablePosition(p)
                              }
                            >
                              Save
                            </button>

                            <button
                              className="admin-action-button"
                              onClick={()=>{
                                setEditingPosition(null);
                                load().catch(e=>
                                  setMsg(e.message)
                                );
                              }}
                            >
                              Cancel
                            </button>
                          </>
                          :
                          <>
                            <button
                              className="admin-action-button"
                              onClick={()=>
                                setEditingPosition(p.id)
                              }
                            >
                              Edit
                            </button>

                            <button
                              className="admin-action-button"
                              onClick={()=>
                                deleteAvailablePosition(p.id)
                              }
                            >
                              Delete
                            </button>
                          </>
                        }
                      </div>
                    }
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    }

{can('HOME')&&
  <section>
    <h2>Footer Links</h2>

    <div className="footer-link-setting">
      <div className="footer-link-setting-title">
        Chartered Organization
      </div>

      <div className="footer-link-setting-fields">
        <label>
          Text
          <input
            value={
              footerLinks.charteredOrganization
            }
            onChange={e=>
              setFooterLinks({
                ...footerLinks,
                charteredOrganization:
                  e.target.value
              })
            }
            required
          />
        </label>

        <label>
          Link
          <input
            type="url"
            placeholder="https://"
            value={
              footerLinks.charteredOrganizationUrl
            }
            onChange={e=>
              setFooterLinks({
                ...footerLinks,
                charteredOrganizationUrl:
                  e.target.value
              })
            }
          />
        </label>
      </div>
    </div>

    <div className="footer-link-setting">
      <div className="footer-link-setting-title">
        Local Council
      </div>

      <div className="footer-link-setting-fields">
        <label>
          Text
          <input
            value={
              footerLinks.localCouncil
            }
            onChange={e=>
              setFooterLinks({
                ...footerLinks,
                localCouncil:
                  e.target.value
              })
            }
            required
          />
        </label>

        <label>
          Link
          <input
            type="url"
            placeholder="https://"
            value={
              footerLinks.localCouncilUrl
            }
            onChange={e=>
              setFooterLinks({
                ...footerLinks,
                localCouncilUrl:
                  e.target.value
              })
            }
          />
        </label>
      </div>
    </div>

    <div className="admin-action-row">
      <button
        type="button"
        className="primary admin-action-button"
        onClick={saveFooterLinks}
      >
        Save
      </button>
    </div>
  </section>
}
    
    {msg&&<div className="toast">{msg}</div>}

  </Page>
}

function NotFound(){
  return <Page title="Page not found">
    <p>The requested page does not exist.</p>
  </Page>
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App/>
    </BrowserRouter>
  </React.StrictMode>
);
