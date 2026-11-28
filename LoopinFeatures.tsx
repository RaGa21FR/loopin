import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome, Ionicons } from '@expo/vector-icons';
import { supabase } from './supabase';

type Section = 'menu' | 'roulette' | 'communities' | 'hangout' | 'editor' | 'shop' | 'settings';
type Profile = {
  id: string;
  username: string;
  avatar_url?: string | null;
  hobbies?: string[] | null;
  games?: string[] | null;
  bio?: string | null;
  profile_theme?: string | null;
  is_private?: boolean;
  points?: number;
};

const BG = '#0D0D1A';
const CARD = '#19182B';
const PURPLE = '#A78BFA';
const MUTED = '#A1A1B5';
const THEMES = [
  { id: 'violet', name: 'Violet glow', color: '#A78BFA', price: 0 },
  { id: 'ocean', name: 'Ocean blue', color: '#60A5FA', price: 100 },
  { id: 'mint', name: 'Mint signal', color: '#6EE7B7', price: 150 },
  { id: 'sunset', name: 'Sunset pulse', color: '#FB923C', price: 200 },
];

export default function LoopinFeatures({ onExit, initialSection = 'menu' }: { onExit: () => void; initialSection?: Section }) {
  const [section, setSection] = useState<Section>(initialSection);
  const [userId, setUserId] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);

  const [matches, setMatches] = useState<Profile[]>([]);
  const [communityList, setCommunityList] = useState<any[]>([]);
  const [myCommunityIds, setMyCommunityIds] = useState<string[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [attendingIds, setAttendingIds] = useState<string[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [ownedItems, setOwnedItems] = useState<string[]>([]);
  const [blocks, setBlocks] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<{ type: 'community' | 'event'; id: string; title: string } | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const [communityName, setCommunityName] = useState('');
  const [communityDescription, setCommunityDescription] = useState('');
  const [communityCategory, setCommunityCategory] = useState('Gaming');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventCapacity, setEventCapacity] = useState('20');
  const [bio, setBio] = useState('');
  const [privacy, setPrivacy] = useState(false);

  const loadProfile = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, avatar_url, hobbies, games, bio, profile_theme, is_private, points')
      .eq('id', user.id)
      .single();
    if (error) {
      Alert.alert('Profile unavailable', error.message);
      return;
    }
    setProfile(data);
    setBio(data.bio || '');
    setPrivacy(!!data.is_private);
  }, []);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  const loadMatches = async () => {
    setBusy(true);
    const { data, error } = await supabase.rpc('get_loopin_matches');
    setBusy(false);
    if (error) {
      Alert.alert('Roulette unavailable', error.message + '\n\nMake sure the Loopin feature migration has been run in Supabase.');
      return;
    }
    const current = profile;
    const ranked = (data || []).map((person: Profile) => {
      const sharedHobbies = (person.hobbies || []).filter(x => (current?.hobbies || []).includes(x)).length;
      const sharedGames = (person.games || []).filter(x => (current?.games || []).includes(x)).length;
      return { ...person, score: sharedHobbies * 2 + sharedGames * 3 };
    }).sort((a: any, b: any) => b.score - a.score);
    setMatches(ranked);
  };

  const sendFriendRequest = async (person: Profile) => {
    const { error } = await supabase.from('friend_requests').insert({
      sender_id: userId,
      receiver_id: person.id,
      status: 'pending',
    });
    if (error) {
      Alert.alert('Request not sent', error.message);
      return;
    }
    Alert.alert('Request sent', 'Your friend request is on its way.');
  };

  const blockPerson = (person: Profile) => {
    Alert.alert('Block user?', person.username + ' will no longer appear in your discovery results.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('user_blocks').insert({
          blocker_id: userId, blocked_id: person.id,
        });
        if (error) Alert.alert('Could not block user', error.message);
        else {
          setMatches(previous => previous.filter(x => x.id !== person.id));
          Alert.alert('Blocked', 'This account has been blocked.');
        }
      }},
    ]);
  };

  const reportPerson = (person: Profile) => {
    Alert.alert('Report ' + person.username + '?', 'Send a safety report for this account? A moderator can review it.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Report', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('user_reports').insert({
          reporter_id: userId, reported_id: person.id, reason: 'Safety concern', details: '',
        });
        if (error) Alert.alert('Report failed', error.message);
        else Alert.alert('Report submitted', 'Thanks for helping keep Loopin safer.');
      }},
    ]);
  };

  const loadCommunities = async () => {
    const [communityResult, membershipResult] = await Promise.all([
      supabase.from('communities').select('id, owner_id, name, description, category, created_at').order('created_at', { ascending: false }).limit(50),
      supabase.from('community_members').select('community_id').eq('user_id', userId),
    ]);
    if (communityResult.error) { Alert.alert('Communities unavailable', communityResult.error.message); return; }
    if (membershipResult.error) { Alert.alert('Memberships unavailable', membershipResult.error.message); return; }
    setCommunityList(communityResult.data || []);
    setMyCommunityIds((membershipResult.data || []).map((x: any) => x.community_id));
  };

  const loadChatMessages = async (chat = activeChat) => {
    if (!chat) return;
    setChatLoading(true);
    const { data, error } = await supabase
      .from('loopin_chat_messages')
      .select('id, chat_type, chat_id, sender_id, body, created_at, sender:profiles!loopin_chat_messages_sender_id_fkey(username, avatar_url)')
      .eq('chat_type', chat.type)
      .eq('chat_id', chat.id)
      .order('created_at', { ascending: true })
      .limit(100);
    setChatLoading(false);
    if (error) {
      Alert.alert('Chat unavailable', error.message);
      return;
    }
    setChatMessages(data || []);
  };

  const openChat = async (type: 'community' | 'event', id: string, title: string) => {
    const next = { type, id, title };
    setActiveChat(next);
    setChatDraft('');
    setChatMessages([]);
    await loadChatMessages(next);
  };

  const sendChatMessage = async () => {
    const body = chatDraft.trim();
    if (!activeChat || !body || body.length > 1000) return;
    const { error } = await supabase.from('loopin_chat_messages').insert({
      chat_type: activeChat.type,
      chat_id: activeChat.id,
      sender_id: userId,
      body,
    });
    if (error) {
      Alert.alert('Message not sent', error.message);
      return;
    }
    setChatDraft('');
    await loadChatMessages();
  };

  const createCommunity = async () => {
    const name = communityName.trim();
    if (name.length < 3) { Alert.alert('Name too short', 'Use at least 3 characters.'); return; }
    setBusy(true);
    const { data, error } = await supabase.from('communities').insert({
      owner_id: userId, name, description: communityDescription.trim(), category: communityCategory,
    }).select('id').single();
    if (!error && data) {
      const join = await supabase.from('community_members').insert({ community_id: data.id, user_id: userId });
      if (join.error) Alert.alert('Created, but could not join', join.error.message);
      setCommunityName(''); setCommunityDescription('');
      await loadCommunities();
      Alert.alert('Community created', 'Your community is ready.');
    } else Alert.alert('Could not create community', error?.message || 'Unknown error');
    setBusy(false);
  };

  const joinCommunity = async (communityId: string) => {
    const { error } = await supabase.from('community_members').insert({ community_id: communityId, user_id: userId });
    if (error) Alert.alert('Could not join', error.message);
    else { setMyCommunityIds(old => [...old, communityId]); }
  };

  const leaveCommunity = async (communityId: string) => {
    const { error } = await supabase.from('community_members').delete().eq('community_id', communityId).eq('user_id', userId);
    if (error) Alert.alert('Could not leave', error.message);
    else setMyCommunityIds(old => old.filter(x => x !== communityId));
  };

  const loadEvents = async () => {
    const [eventResult, attendanceResult] = await Promise.all([
      supabase.from('hangout_events').select('id, creator_id, title, description, starts_at, capacity').gte('starts_at', new Date().toISOString()).order('starts_at').limit(50),
      supabase.from('hangout_attendees').select('event_id').eq('user_id', userId),
    ]);
    if (eventResult.error) { Alert.alert('Hangouts unavailable', eventResult.error.message); return; }
    if (attendanceResult.error) { Alert.alert('Attendance unavailable', attendanceResult.error.message); return; }
    setEvents(eventResult.data || []);
    setAttendingIds((attendanceResult.data || []).map((x: any) => x.event_id));
  };

  const createEvent = async () => {
    const date = new Date(eventDate);
    const capacity = Number(eventCapacity);
    if (eventTitle.trim().length < 3) { Alert.alert('Title too short', 'Use at least 3 characters.'); return; }
    if (!eventDate.trim() || Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
      Alert.alert('Invalid date', 'Enter a future date, for example 2026-12-10 18:30.'); return;
    }
    if (!Number.isInteger(capacity) || capacity < 2 || capacity > 100) {
      Alert.alert('Invalid capacity', 'Choose between 2 and 100 participants.'); return;
    }
    const { error } = await supabase.from('hangout_events').insert({
      creator_id: userId, title: eventTitle.trim(), description: eventDescription.trim(),
      starts_at: date.toISOString(), capacity,
    });
    if (error) Alert.alert('Could not create hangout', error.message);
    else {
      setEventTitle(''); setEventDescription(''); setEventDate('');
      await loadEvents();
      Alert.alert('Hangout created', 'Your online hangout is now listed.');
    }
  };

  const toggleAttendance = async (event: any) => {
    if (attendingIds.includes(event.id)) {
      const { error } = await supabase.from('hangout_attendees').delete().eq('event_id', event.id).eq('user_id', userId);
      if (error) Alert.alert('Could not leave', error.message);
      else setAttendingIds(old => old.filter(x => x !== event.id));
    } else {
      const { error } = await supabase.rpc('join_loopin_hangout', { p_event_id: event.id });
      if (error) Alert.alert('Could not join', error.message);
      else setAttendingIds(old => [...old, event.id]);
    }
  };

  const saveEditor = async () => {
    const { error } = await supabase.from('profiles').update({ bio: bio.trim(), profile_theme: profile?.profile_theme || 'violet' }).eq('id', userId);
    if (error) Alert.alert('Could not save profile', error.message);
    else { await loadProfile(); Alert.alert('Saved', 'Your profile changes are live.'); }
  };

  const setTheme = async (theme: string) => {
    const { error } = await supabase.from('profiles').update({ profile_theme: theme }).eq('id', userId);
    if (error) Alert.alert('Could not apply theme', error.message);
    else setProfile(old => old ? { ...old, profile_theme: theme } : old);
  };

  const loadShop = async () => {
    const [itemsResult, inventoryResult] = await Promise.all([
      supabase.from('shop_items').select('id, name, description, price').order('price'),
      supabase.from('user_inventory').select('item_id').eq('user_id', userId),
    ]);
    if (itemsResult.error) { Alert.alert('Shop unavailable', itemsResult.error.message); return; }
    if (inventoryResult.error) { Alert.alert('Inventory unavailable', inventoryResult.error.message); return; }
    setItems(itemsResult.data || []);
    setOwnedItems((inventoryResult.data || []).map((x: any) => x.item_id));
  };

  const claimPoints = async () => {
    const { error } = await supabase.rpc('claim_daily_loopin_points');
    if (error) { Alert.alert('Daily points', error.message); return; }
    await loadProfile();
    Alert.alert('10 points added', 'Come back tomorrow for another daily reward.');
  };

  const buyItem = async (item: any) => {
    const { error } = await supabase.rpc('purchase_loopin_item', { item_key: item.id });
    if (error) { Alert.alert('Purchase failed', error.message); return; }
    await Promise.all([loadProfile(), loadShop()]);
    Alert.alert('Purchased', item.name + ' has been added to your collection.');
  };

  const loadBlocks = async () => {
    const { data, error } = await supabase.from('user_blocks').select('id, blocked_id').eq('blocker_id', userId);
    if (error) { Alert.alert('Blocked list unavailable', error.message); return; }
    const ids = (data || []).map((x: any) => x.blocked_id);
    if (!ids.length) { setBlocks([]); return; }
    const { data: people, error: peopleError } = await supabase.from('profiles').select('id, username').in('id', ids);
    if (peopleError) { Alert.alert('Could not load blocked profiles', peopleError.message); return; }
    setBlocks((data || []).map((x: any) => ({ ...x, person: (people || []).find((p: any) => p.id === x.blocked_id) })));
  };

  const unblock = async (blockId: string) => {
    const { error } = await supabase.from('user_blocks').delete().eq('id', blockId);
    if (error) Alert.alert('Could not unblock', error.message);
    else setBlocks(old => old.filter(x => x.id !== blockId));
  };

  const togglePrivacy = async () => {
    const next = !privacy;
    const { error } = await supabase.from('profiles').update({ is_private: next }).eq('id', userId);
    if (error) Alert.alert('Could not update privacy', error.message);
    else { setPrivacy(next); setProfile(old => old ? { ...old, is_private: next } : old); }
  };

  // Load the data needed by whichever feature the home screen opened.
  useEffect(() => {
    if (!userId) return;
    if (section === 'roulette') loadMatches();
    if (section === 'communities') loadCommunities();
    if (section === 'hangout') loadEvents();
    if (section === 'shop' || section === 'editor') loadShop();
    if (section === 'settings') loadBlocks();
  }, [userId, section]);

  const back = () => {
    if (section !== 'menu') setSection('menu');
    else onExit();
  };

  const title = section === 'roulette' ? 'Friend Roulette'
    : section === 'communities' ? 'Communities'
    : section === 'hangout' ? 'Hangout'
    : section === 'editor' ? 'Profile Editor'
    : section === 'shop' ? 'Loopin Shop'
    : section === 'settings' ? 'Settings' : 'Explore Loopin';

  const button = (label: string, action: () => void, secondary = false) => (
    <TouchableOpacity onPress={action} style={{
      backgroundColor: secondary ? '#292344' : PURPLE,
      padding: 14, borderRadius: 13, alignItems: 'center', marginTop: 10,
    }}>
      <Text style={{ color: secondary ? 'white' : BG, fontWeight: '700', fontSize: 15 }}>{label}</Text>
    </TouchableOpacity>
  );

  const input = (value: string, change: (value: string) => void, placeholder: string, multiline = false) => (
    <TextInput value={value} onChangeText={change} placeholder={placeholder} placeholderTextColor="#77778D"
      multiline={multiline} style={{
        backgroundColor: '#171727', color: 'white', borderColor: '#30304A', borderWidth: 1,
        borderRadius: 12, padding: 14, minHeight: multiline ? 90 : 48, marginTop: 10,
        textAlignVertical: multiline ? 'top' : 'center',
      }} />
  );

  const card = (children: any, key?: string) => (
    <View key={key} style={{ backgroundColor: CARD, borderWidth: 1, borderColor: '#383052', borderRadius: 16, padding: 15, marginTop: 12 }}>
      {children}
    </View>
  );

  const label = (text: string) => <Text style={{ color: MUTED, marginTop: 14, fontSize: 13 }}>{text}</Text>;

  if (!userId && !profile) {
    return <View style={{ flex: 1, backgroundColor: BG, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator color={PURPLE} />
      <Text style={{ color: MUTED, marginTop: 12 }}>Loading Loopin...</Text>
    </View>;
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: BG }} contentContainerStyle={{ padding: 22, paddingTop: 58, paddingBottom: 45 }}>
      <TouchableOpacity onPress={back} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 22 }}>
        <Ionicons name="chevron-back" size={22} color={PURPLE} />
        <Text style={{ color: PURPLE, fontSize: 16, fontWeight: '600' }}>{section === 'menu' ? 'Home' : 'Explore'}</Text>
      </TouchableOpacity>
      <Text style={{ color: PURPLE, fontSize: 34, fontWeight: '800', letterSpacing: -1 }}>{title}</Text>
      {activeChat ? <>
        <TouchableOpacity onPress={() => { setActiveChat(null); setChatMessages([]); }} style={{ marginTop: 16, paddingVertical: 8 }}>
          <Text style={{ color: PURPLE, fontWeight: '700' }}>‹ Back to {activeChat.type === 'community' ? 'communities' : 'events'}</Text>
        </TouchableOpacity>
        <Text style={{ color: MUTED, marginTop: 4 }}>{activeChat.title} · Chat</Text>
        <View style={{ marginTop: 14, gap: 12 }}>
          {chatLoading && <ActivityIndicator color={PURPLE} />}
          {chatMessages.map(message => {
            const mine = message.sender_id === userId;
            const sender = Array.isArray(message.sender) ? message.sender[0] : message.sender;
            return <View key={message.id} style={{ flexDirection: 'row', justifyContent: mine ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: 8 }}>
              {!mine && (sender?.avatar_url
                ? <Image source={{ uri: sender.avatar_url }} style={{ width: 34, height: 34, borderRadius: 17 }} />
                : <FontAwesome name="user-circle-o" size={32} color={PURPLE} />)}
              <View style={{ maxWidth: '82%', alignItems: mine ? 'flex-end' : 'flex-start' }}>
                {!mine && <Text style={{ color: PURPLE, fontWeight: '700', fontSize: 12, marginBottom: 4 }}>{sender?.username || 'Loopin user'}</Text>}
                <View style={{ backgroundColor: mine ? '#514078' : '#242238', borderRadius: 16, padding: 11, borderTopRightRadius: mine ? 5 : 16, borderTopLeftRadius: mine ? 16 : 5 }}>
                  <Text style={{ color: 'white', fontSize: 15 }}>{message.body}</Text>
                </View>
                <Text style={{ color: '#77778D', fontSize: 10, marginTop: 4 }}>{new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
              </View>
              {mine && (profile?.avatar_url
                ? <Image source={{ uri: profile.avatar_url }} style={{ width: 34, height: 34, borderRadius: 17 }} />
                : <FontAwesome name="user-circle-o" size={32} color={PURPLE} />)}
            </View>;
          })}
          {!chatLoading && chatMessages.length === 0 && <Text style={{ color: MUTED, textAlign: 'center', marginTop: 30 }}>No messages yet. Start the conversation.</Text>}
        </View>
        <TouchableOpacity onPress={() => loadChatMessages()} style={{ alignSelf: 'flex-end', marginTop: 12, padding: 8 }}>
          <Text style={{ color: PURPLE }}>Refresh chat</Text>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 12 }}>
          <TextInput value={chatDraft} onChangeText={setChatDraft} placeholder="Write a message..." placeholderTextColor="#77778D"
            multiline maxLength={1000} style={{ flex: 1, backgroundColor: '#171727', color: 'white', borderColor: '#383052', borderWidth: 1, borderRadius: 18, padding: 12, maxHeight: 110 }} />
          <TouchableOpacity onPress={sendChatMessage} disabled={!chatDraft.trim()} style={{ backgroundColor: PURPLE, borderRadius: 18, padding: 13, opacity: chatDraft.trim() ? 1 : 0.45 }}>
            <Ionicons name="send" size={20} color={BG} />
          </TouchableOpacity>
        </View>
      </> : <>
      {section === 'menu' ? <>
        <Text style={{ color: MUTED, marginTop: 6, marginBottom: 14 }}>Choose what you want to do.</Text>
        {([
          ['roulette', 'Friend Roulette', 'Find people in your age group with shared interests.', 'shuffle-outline'],
          ['communities', 'Communities & Events', 'Find your corner of Loopin.', 'people-outline'],
          ['hangout', 'Hangout', 'Create or join online group sessions.', 'calendar-outline'],
          ['editor', 'Profile Editor', 'Make your profile feel like yours.', 'color-palette-outline'],
          ['shop', 'Shop', 'Unlock profile themes with Loopin points.', 'storefront-outline'],
          ['settings', 'Settings & Safety', 'Privacy, blocks and account controls.', 'shield-checkmark-outline'],
        ] as const).map(([key, name, desc, icon]) => (
          <TouchableOpacity key={key} onPress={() => {
            setSection(key);
            if (key === 'roulette') loadMatches();
            if (key === 'communities') loadCommunities();
            if (key === 'hangout') loadEvents();
            if (key === 'shop' || key === 'editor') loadShop();
            if (key === 'settings') loadBlocks();
          }} style={{ backgroundColor: CARD, borderColor: '#383052', borderWidth: 1, borderRadius: 16, padding: 18, marginTop: 12, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name={icon as any} size={30} color={PURPLE} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={{ color: 'white', fontSize: 17, fontWeight: '700' }}>{name}</Text>
              <Text style={{ color: MUTED, marginTop: 4 }}>{desc}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={MUTED} />
          </TouchableOpacity>
        ))}
      </> : null}

      {section === 'roulette' ? <>
        <Text style={{ color: MUTED, marginTop: 8 }}>Matches stay within your age group. Exact ages and precise locations are not shown.</Text>
        {button(busy ? 'Finding people...' : 'Refresh matches', loadMatches)}
        {matches.map(person => {
          const sharedGames = (person.games || []).filter(x => (profile?.games || []).includes(x));
          const sharedHobbies = (person.hobbies || []).filter(x => (profile?.hobbies || []).includes(x));
          return card(<>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {person.avatar_url ? <Image source={{ uri: person.avatar_url }} style={{ width: 48, height: 48, borderRadius: 24 }} /> : <FontAwesome name="user-circle-o" size={42} color={PURPLE} />}
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ color: 'white', fontWeight: '700', fontSize: 17 }}>{person.username}</Text>
                <Text style={{ color: MUTED, marginTop: 3 }}>Shared interests: {sharedGames.length + sharedHobbies.length}</Text>
              </View>
            </View>
            {!!sharedGames.length && <Text style={{ color: MUTED, marginTop: 10 }}>Games: {sharedGames.slice(0, 4).join(', ')}</Text>}
            {!!sharedHobbies.length && <Text style={{ color: MUTED, marginTop: 5 }}>Hobbies: {sharedHobbies.slice(0, 4).join(', ')}</Text>}
            {button('Send friend request', () => sendFriendRequest(person))}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <TouchableOpacity onPress={() => reportPerson(person)} style={{ padding: 8 }}><Text style={{ color: '#FCA5A5' }}>Report</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => blockPerson(person)} style={{ padding: 8 }}><Text style={{ color: MUTED }}>Block</Text></TouchableOpacity>
            </View>
          </>, person.id);
        })}
        {!busy && matches.length === 0 && <Text style={{ color: MUTED, marginTop: 18 }}>No matches yet. Try again later or add more interests to your profile.</Text>}
      </> : null}

      {section === 'communities' ? <>
        <Text style={{ color: MUTED, marginTop: 8 }}>Create a community or join one that shares your interests.</Text>
        {card(<>
          <Text style={{ color: 'white', fontSize: 18, fontWeight: '700' }}>Create a community</Text>
          {input(communityName, setCommunityName, 'Community name')}
          {input(communityDescription, setCommunityDescription, 'What is it about?', true)}
          {input(communityCategory, setCommunityCategory, 'Category (Gaming, Art, Music...)')}
          {button(busy ? 'Creating...' : 'Create community', createCommunity)}
        </>)}
        {communityList.map(community => {
          const joined = myCommunityIds.includes(community.id);
          return card(<>
            <Text style={{ color: PURPLE, fontSize: 12, fontWeight: '700' }}>{community.category}</Text>
            <Text style={{ color: 'white', fontSize: 18, fontWeight: '700', marginTop: 5 }}>{community.name}</Text>
            <Text style={{ color: MUTED, marginTop: 6 }}>{community.description || 'A new Loopin community.'}</Text>
            {button(joined ? 'Leave community' : 'Join community', () => joined ? leaveCommunity(community.id) : joinCommunity(community.id), joined)}
            {joined && button('Open community chat', () => openChat('community', community.id, community.name), true)}
          </>, community.id);
        })}
        {communityList.length === 0 && <Text style={{ color: MUTED, marginTop: 18 }}>No communities yet. Start the first one.</Text>}
      </> : null}

      {section === 'hangout' ? <>
        <Text style={{ color: MUTED, marginTop: 8 }}>Hangouts are online-only in this version. Never post a home address or private meeting location.</Text>
        {card(<>
          <Text style={{ color: 'white', fontSize: 18, fontWeight: '700' }}>Create an online hangout</Text>
          {input(eventTitle, setEventTitle, 'Hangout title')}
          {input(eventDescription, setEventDescription, 'What are you planning?', true)}
          {input(eventDate, setEventDate, 'Date and time, e.g. 2026-12-10T18:30')}
          {input(eventCapacity, setEventCapacity, 'Maximum participants (2-100)')}
          {button('Create hangout', createEvent)}
        </>)}
        {events.map(event => {
          const joined = attendingIds.includes(event.id);
          return card(<>
            <Text style={{ color: 'white', fontSize: 18, fontWeight: '700' }}>{event.title}</Text>
            <Text style={{ color: MUTED, marginTop: 5 }}>{new Date(event.starts_at).toLocaleString()}</Text>
            <Text style={{ color: MUTED, marginTop: 7 }}>{event.description}</Text>
            <Text style={{ color: MUTED, marginTop: 7 }}>Online · Up to {event.capacity} participants</Text>
            {button(joined ? 'Leave hangout' : 'Join hangout', () => toggleAttendance(event), joined)}
            {joined && button('Open event chat', () => openChat('event', event.id, event.title), true)}
          </>, event.id);
        })}
        {events.length === 0 && <Text style={{ color: MUTED, marginTop: 18 }}>No upcoming hangouts. Create one to get started.</Text>}
      </> : null}

      {section === 'editor' ? <>
        <Text style={{ color: MUTED, marginTop: 8 }}>Add a short bio and choose an accent theme. Keep personal contact details private.</Text>
        {card(<>
          <Text style={{ color: 'white', fontSize: 18, fontWeight: '700' }}>Your profile</Text>
          <Text style={{ color: MUTED, marginTop: 10 }}>@{profile?.username || 'username'}</Text>
          {input(bio, setBio, 'A little about you...', true)}
          <Text style={{ color: MUTED, marginTop: 16 }}>Profile accent</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
            {THEMES.filter(theme => theme.id === 'violet' || ownedItems.includes(theme.id)).map(theme => (
              <TouchableOpacity key={theme.id} onPress={() => setTheme(theme.id)} style={{
                borderWidth: profile?.profile_theme === theme.id ? 3 : 1,
                borderColor: theme.color, borderRadius: 12, padding: 12, backgroundColor: '#11111D',
              }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: theme.color, alignSelf: 'center' }} />
                <Text style={{ color: 'white', marginTop: 6 }}>{theme.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {button('Save profile', saveEditor)}
        </>)}
      </> : null}

      {section === 'shop' ? <>
        <Text style={{ color: MUTED, marginTop: 8 }}>Your balance</Text>
        <Text style={{ color: PURPLE, fontSize: 36, fontWeight: '800', marginTop: 4 }}>{profile?.points ?? 0} points</Text>
        {button('Claim daily 10 points', claimPoints)}
        <Text style={{ color: MUTED, marginTop: 18 }}>Profile themes</Text>
        {items.map(item => {
          const owned = ownedItems.includes(item.id);
          const theme = THEMES.find(x => x.id === item.id);
          return card(<>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: theme?.color || PURPLE }} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: 'white', fontSize: 17, fontWeight: '700' }}>{item.name}</Text>
                <Text style={{ color: MUTED, marginTop: 3 }}>{item.description}</Text>
              </View>
              <Text style={{ color: PURPLE, fontWeight: '700' }}>{item.price === 0 ? 'Free' : item.price + ' pts'}</Text>
            </View>
            {button(owned ? 'Owned' : item.price === 0 ? 'Add to collection' : 'Purchase', () => owned ? null : buyItem(item), owned)}
            {owned && button('Apply theme', () => setTheme(item.id), true)}
          </>, item.id);
        })}
        {items.length === 0 && <Text style={{ color: MUTED, marginTop: 16 }}>The shop will appear after the database migration is installed.</Text>}
      </> : null}

      {section === 'settings' ? <>
        <Text style={{ color: MUTED, marginTop: 8 }}>Privacy and safety controls.</Text>
        {card(<>
          <Text style={{ color: 'white', fontSize: 17, fontWeight: '700' }}>Private profile</Text>
          <Text style={{ color: MUTED, marginTop: 5 }}>When enabled, your profile is excluded from Friend Roulette discovery.</Text>
          {button(privacy ? 'Turn profile public' : 'Make profile private', togglePrivacy, true)}
        </>)}
        <Text style={{ color: 'white', fontSize: 18, fontWeight: '700', marginTop: 24 }}>Blocked accounts</Text>
        {blocks.map(block => card(<View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ color: 'white', flex: 1 }}>{block.person?.username || 'Loopin user'}</Text>
          <TouchableOpacity onPress={() => unblock(block.id)}><Text style={{ color: PURPLE, fontWeight: '700' }}>Unblock</Text></TouchableOpacity>
        </View>, block.id))}
        {blocks.length === 0 && <Text style={{ color: MUTED, marginTop: 8 }}>You have not blocked anyone.</Text>}
        {button('Refresh blocked accounts', loadBlocks, true)}
        {card(<>
          <Text style={{ color: 'white', fontSize: 17, fontWeight: '700' }}>Safety reminder</Text>
          <Text style={{ color: MUTED, marginTop: 6, lineHeight: 21 }}>Do not share passwords, phone numbers, home addresses or live location with people you meet online. Block and report accounts that make you uncomfortable.</Text>
        </>)}
      </> : null}
      </>}
    </ScrollView>
  );
}
