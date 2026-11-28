import { supabase } from './supabase';
import LoopinFeatures from './LoopinFeatures';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { Picker } from '@react-native-picker/picker';
import { Country, City } from 'country-state-city';
import { FontAwesome } from '@expo/vector-icons';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { useState, useEffect } from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

export default function App() {
  const [screen, setScreen] = useState('welcome');
  const [featureSection, setFeatureSection] = useState<'menu' | 'roulette' | 'communities' | 'hangout' | 'editor' | 'shop' | 'settings'>('menu');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [viewedFriend, setViewedFriend] = useState<any>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [suggestionMessage, setSuggestionMessage] = useState('');
    const [currentUserId, setCurrentUserId] = useState('');
    const [city, setCity] = useState('');
const [age, setAge] = useState('');
const [country, setCountry] = useState('');
const [hobbies, setHobbies] = useState<string[]>([]);
const [games, setGames] = useState<string[]>([]);
const [avatarUrl, setAvatarUrl] = useState('');
const [friendSearch, setFriendSearch] = useState('');
const [searchResults, setSearchResults] = useState<any[]>([]);
const [searching, setSearching] = useState(false);
const [incomingRequests, setIncomingRequests] = useState<any[]>([]);
const [myFriends, setMyFriends] = useState<any[]>([]);
const [conversations, setConversations] = useState<any[]>([]);
const [selectedConversation, setSelectedConversation] = useState<any>(null);
const [messages, setMessages] = useState<any[]>([]);
const [newMessage, setNewMessage] = useState('');
const [groupName, setGroupName] = useState('');
const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
const [showCreateGroup, setShowCreateGroup] = useState(false);
const [countryCode, setCountryCode] = useState('');
const [availableCities, setAvailableCities] = useState<any[]>([]);
const [citySearch, setCitySearch] = useState('');
const loadProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('username, country, city, age, hobbies, avatar_url, games')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('Profile loading error:', error.message);
    return;
  }

  setUsername(data.username || '');
  setCountry(data.country || '');
  setCity(data.city || '');
  setAge(data.age ? String(data.age) : '');
  setHobbies(data.hobbies || []);
  setGames(data.games || []);
  setAvatarUrl(data.avatar_url || '');
  console.log('Loaded avatar:', data.avatar_url);

  const selectedCountry = Country.getAllCountries().find(
    item => item.name === data.country
  );

  setCountryCode(selectedCountry?.isoCode || '');

  setAvailableCities(
    selectedCountry
      ? City.getCitiesOfCountry(selectedCountry.isoCode) || []
      : []
  );

  setCitySearch(data.city || '');
};
useEffect(() => {
  const restoreSession = async () => {
    const { data: { session }, error } =
      await supabase.auth.getSession();

    if (error) {
      console.error('Session restore error:', error.message);
      return;
    }

    if (session) {
  await loadProfile(session.user.id);
  setScreen('home');
}
  };

  restoreSession();
}, []);
 const filteredCities = (() => {
  const search = citySearch
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

  if (!search || search.length < 2) return [];

  const results = [];
  const seen = new Set();

  for (const item of availableCities) {
    const name = item.name.toLowerCase();

    if (
      !seen.has(name) &&
      name.normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .includes(search)
    ) {
      seen.add(name);
      results.push(item);

      if (results.length === 30) break;
    }
  }

  return results;
})();

  // PASTE CONNECTION TEST HERE

  const loadIncomingRequests = async () => {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
  Alert.alert('Debug', 'No authenticated user found.');
  return;
}

Alert.alert('Debug', `User ID: ${user.id}`);
  console.log('Logged-in user:', user.id);
console.log('User email:', user.email);

  const { data: requests, error } = await supabase
    .from('friend_requests')
    .select('id, sender_id, created_at')
    .eq('receiver_id', user.id)
    .eq('status', 'pending');

  if (error) {
    Alert.alert('Error', error.message);
    return;
  }

  if (!requests || requests.length === 0) {
    setIncomingRequests([]);
    return;
  }

  const senderIds = requests.map(request => request.sender_id);

  const { data: profiles, error: profileError } = await supabase
    .from('profiles')
    .select('id, username, avatar_url')
    .in('id', senderIds);

  if (profileError) {
    Alert.alert('Error', profileError.message);
    return;
  }

  const combined = requests.map(request => ({
    ...request,
    sender: profiles?.find(profile => profile.id === request.sender_id),
  }));

  setIncomingRequests(combined);
};
  const handleRegister = async () => {
  if (!email || !username || !password || !confirmPassword) {
    Alert.alert('Missing information', 'Please fill in all fields.');
    return;
  }

  if (password !== confirmPassword) {
    Alert.alert('Password mismatch', 'Your passwords do not match.');
    return;
  }

  if (password.length < 8) {
    Alert.alert('Weak password', 'Your password must have at least 8 characters.');
    return;
  }
console.log('Username being sent:', username);
  const { data, error } = await supabase.auth.signUp({
  email: email.trim(),
  password,
  options: {
    data: {
      username: username.trim(),
    },
  },
});
  if (error) {
    Alert.alert('Registration failed', error.message);
    return;
  }

  Alert.alert(
    'Account created!',
    'Your account has been registered. Check your email if confirmation is required.'
  );
};
const handleLogin = async () => {
  if (!email || !password) {
    Alert.alert('Missing information', 'Enter your email and password.');
    return;
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    Alert.alert('Login failed', error.message);
    return;
  }

  if (data.user) {
    await loadProfile(data.user.id);
  }

  Alert.alert('Success', 'Login worked!');
  setScreen('home');
};
const handlePickImage = async () => {
  const permission =
    await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    Alert.alert('Permission required', 'Allow access to your gallery.');
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });

  if (result.canceled) return;

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    Alert.alert('Error', 'You must be logged in.');
    return;
  }

  try {
    const image = result.assets[0];

const base64 = await FileSystem.readAsStringAsync(image.uri, {
  encoding: FileSystem.EncodingType.Base64,
});

const fileData = decode(base64);
console.log('Image MIME:', image.mimeType);
console.log('Base64 length:', base64.length);
console.log('Decoded bytes:', fileData.byteLength);
console.log('Image URI:', image.uri);

    const extension = image.uri.split('.').pop()?.split('?')[0] || 'jpg';
    const filePath = `${user.id}/avatar-${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, fileData, {
        contentType: image.mimeType?.startsWith('image/')
  ? image.mimeType
  : 'image/jpeg',
      });

    if (uploadError) throw uploadError;

    const { data: publicUrl } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: publicUrl.publicUrl })
      .eq('id', user.id);

    if (updateError) throw updateError;

    setAvatarUrl(publicUrl.publicUrl);
    Alert.alert('Success', 'Profile picture uploaded!');
  } catch (error: any) {
    Alert.alert('Upload failed', error.message);
  }
};
const handleSearchFriends = async () => {
  const search = friendSearch.trim();

  if (!search) {
    setSearchResults([]);
    return;
  }

  setSearching(true);

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    setSearching(false);
    return;
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, avatar_url')
    .ilike('username', `%${search}%`)
    .neq('id', user.id)
    .eq('is_private', false)
    .limit(20);

  setSearching(false);

  if (error) {
    Alert.alert('Search failed', error.message);
    return;
  }

  setSearchResults(data || []);
};
const loadMyFriends = async () => {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return;

  const { data: requests, error } = await supabase
    .from('friend_requests')
    .select('sender_id, receiver_id')
    .eq('status', 'accepted')
    .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);

  if (error) {
    Alert.alert('Error', error.message);
    return;
  }

  const friendIds = (requests || []).map(request =>
    request.sender_id === user.id
      ? request.receiver_id
      : request.sender_id
  );

  if (friendIds.length === 0) {
    setMyFriends([]);
    return;
  }

  const { data: profiles, error: profileError } = await supabase
    .from('profiles')
   .select('id, username, avatar_url, age, hobbies, games, bio, profile_theme')
    .in('id', friendIds);

  if (profileError) {
    Alert.alert('Error', profileError.message);
    return;
  }

  setMyFriends(profiles || []);
};
const loadConversations = async () => {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return;

  const { data: memberships, error: memberError } = await supabase
    .from('conversation_members')
    .select('conversation_id')
    .eq('user_id', user.id);

  if (memberError) {
    Alert.alert('Error', memberError.message);
    return;
  }

  const ids = (memberships || []).map(item => item.conversation_id);

  if (ids.length === 0) {
    setConversations([]);
    return;
  }

  const { data, error } = await supabase
    .from('conversations')
    .select('id, name, is_group, created_at')
    .in('id', ids)
    .order('created_at', { ascending: false });

  if (error) {
    Alert.alert('Error', error.message);
    return;
  }

  setConversations(data || []);
};
const loadMessages = async (conversationId: string) => {
  const { data, error } = await supabase
    .from('messages')
    .select('id, sender_id, content, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) {
    Alert.alert('Error', error.message);
    return;
  }

  setMessages(data || []);
};
const sendMessage = async () => {
  const content = newMessage.trim();

  if (!content || !selectedConversation) return;

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return;

  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: selectedConversation.id,
      sender_id: user.id,
      content: content,
    })
    .select()
    .single();

  if (error) {
    Alert.alert('Message failed', error.message);
    return;
  }

  setMessages(previous => [...previous, data]);
  setNewMessage('');
};

const openPrivateChat = async (friend: any) => {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return;
  setCurrentUserId(user.id);

  // Find my existing conversations
  const { data: myMemberships, error: myError } = await supabase
    .from('conversation_members')
    .select('conversation_id')
    .eq('user_id', user.id);

  if (myError) {
    Alert.alert('Error', myError.message);
    return;
  }

  const myIds = (myMemberships || []).map(item => item.conversation_id);

  // Check for an existing private chat
  if (myIds.length > 0) {
    const { data: friendMemberships, error: friendError } = await supabase
      .from('conversation_members')
      .select('conversation_id')
      .eq('user_id', friend.id)
      .in('conversation_id', myIds);

    if (friendError) {
      Alert.alert('Error', friendError.message);
      return;
    }

    const sharedIds = (friendMemberships || []).map(item => item.conversation_id);

    if (sharedIds.length > 0) {
      const { data: existing, error: existingError } = await supabase
        .from('conversations')
        .select('*')
        .in('id', sharedIds)
        .eq('is_group', false)
        .maybeSingle();

      if (existingError) {
        Alert.alert('Error', existingError.message);
        return;
      }

      if (existing) {
        setSelectedConversation({
          ...existing,
          name: friend.username,
        });

        await loadMessages(existing.id);
        setScreen('chat');
        return;
      }
    }
  }

  // Create a new private conversation
  const { data: conversation, error } = await supabase
    .from('conversations')
    .insert({
      is_group: false,
      created_by: user.id,
    })
    .select()
    .single();

  if (error) {
    Alert.alert('Conversation error', error.message);
    return;
  }

  // Add both users
  const { error: memberError } = await supabase
    .from('conversation_members')
    .insert([
      { conversation_id: conversation.id, user_id: user.id },
      { conversation_id: conversation.id, user_id: friend.id },
    ]);

  if (memberError) {
    Alert.alert('Member error', memberError.message);
    return;
  }

  setSelectedConversation({
    ...conversation,
    name: friend.username,
  });

  await loadMessages(conversation.id);
  setScreen('chat');
};

const createGroupChat = async () => {
  const name = groupName.trim();
  if (name.length < 2) {
    Alert.alert('Name your group', 'Enter a group name with at least 2 characters.');
    return;
  }
  if (selectedFriends.length < 2) {
    Alert.alert('Add more friends', 'Choose at least 2 friends for a group chat.');
    return;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data: conversation, error: conversationError } = await supabase
    .from('conversations')
    .insert({ name, is_group: true, created_by: user.id })
    .select()
    .single();

  if (conversationError || !conversation) {
    Alert.alert('Group creation failed', conversationError?.message || 'Could not create the group.');
    return;
  }

  const members = [user.id, ...selectedFriends].map(memberId => ({
    conversation_id: conversation.id,
    user_id: memberId,
    added_by: user.id,
  }));
  const { error: membersError } = await supabase.from('conversation_members').insert(members);

  if (membersError) {
    Alert.alert('Could not add group members', membersError.message);
    return;
  }

  setGroupName('');
  setSelectedFriends([]);
  setShowCreateGroup(false);
  setSelectedConversation(conversation);
  setCurrentUserId(user.id);
  await loadMessages(conversation.id);
  await loadConversations();
  setScreen('chat');
};

const handleSaveProfile = async () => {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    Alert.alert('Error', 'You must be logged in.');
    return;
  }

  const parsedAge = Number(age);

  if (!Number.isInteger(parsedAge) || parsedAge < 10 || parsedAge > 120) {
    Alert.alert('Invalid age', 'Please enter a valid age.');
    return;
  }

  if (!country || !city) {
  Alert.alert('Missing location', 'Please select your country and city.');
  return;
}

  const { error } = await supabase
    .from('profiles')
    .update({
  games: games,
  country: country,
  city: city,
  age: parsedAge,
  hobbies: hobbies,
})
    .eq('id', user.id);

  if (error) {
    Alert.alert('Error', error.message);
    return;
  }

  Alert.alert('Saved!', 'Your profile has been updated.');
};
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="light" />

      {screen === 'welcome' ? (
        <>
          <Text style={styles.logo}>loopin</Text>
          <Text style={styles.subtitle}>Find your people.</Text>

          <View style={styles.card}>
            <Text style={styles.welcome}>Welcome to Loopin</Text>
            <Text style={styles.description}>
              Discover communities, meet new people, and find your next hangout.
            </Text>

            <TouchableOpacity
              style={styles.button}
              onPress={() => setScreen('register')}
            >
              <Text style={styles.buttonText}>Get started</Text>
            </TouchableOpacity>

            <TouchableOpacity
  style={styles.loginButton}
  onPress={() => setScreen('login')}
>
              <Text style={styles.loginText}>I already have an account</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footer}>Your world. Your people. Your Loopin.</Text>
        </>
           ) : screen === 'register' ? (
        <ScrollView
          contentContainerStyle={styles.formContainer}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <TouchableOpacity onPress={() => setScreen('welcome')}>
            <Text style={styles.back}>‹ Back</Text>
          </TouchableOpacity>

          <Text style={styles.logo}>loopin</Text>
          <Text style={styles.formTitle}>Create your account</Text>
          <Text style={styles.subtitle}>Join your people.</Text>

          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor="#85859B"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            returnKeyType="next"
          />

          <TextInput
            style={styles.input}
            placeholder="Username"
            placeholderTextColor="#85859B"
            autoCapitalize="none"
            value={username}
            onChangeText={setUsername}
            returnKeyType="next"
          />

          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Password"
              placeholderTextColor="#85859B"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              returnKeyType="next"
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Text style={styles.showButton}>
                {showPassword ? 'Hide' : 'Show'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Confirm password"
              placeholderTextColor="#85859B"
              secureTextEntry={!showConfirmPassword}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              returnKeyType="done"
            />
            <TouchableOpacity
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              <Text style={styles.showButton}>
                {showConfirmPassword ? 'Hide' : 'Show'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.button} onPress={handleRegister}>
  <Text style={styles.buttonText}>Create account</Text>
</TouchableOpacity>

          <Text style={styles.note}>
            Account creation will be connected to our secure database later.
          </Text>
                    </ScrollView>
      ) : screen === 'login' ? (
  <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.logo}>loopin</Text>
          <Text style={styles.welcome}>Welcome back</Text>

          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity style={styles.button} onPress={handleLogin}>
            <Text style={styles.buttonText}>Log in</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setScreen('welcome')}>
            <Text style={styles.loginText}>Back</Text>
         </TouchableOpacity>
</ScrollView>
) : screen === 'friendProfile' ? (
  <ScrollView
    contentContainerStyle={{
      flexGrow: 1,
      padding: 25,
      paddingTop: 55,
      backgroundColor: '#0D0D1A',
      alignItems: 'center',
    }}
  >
    <Text style={styles.logo}>Profile</Text>

    {viewedFriend?.avatar_url ? (
      <Image
        source={{ uri: viewedFriend.avatar_url }}
        style={{ width: 110, height: 110, borderRadius: 60, marginTop: 20 }}
      />
    ) : (
      <FontAwesome
        name="user-circle-o"
        size={110}
        color="#A78BFA"
      />
    )}

    <Text style={{ color: 'white', fontSize: 25, fontWeight: 'bold', marginTop: 15 }}>
      {viewedFriend?.username}
    </Text>

    <View style={{ width: '100%', marginTop: 30 }}>
      {[
        ['Age group', viewedFriend?.age <= 12 ? '10-12' : viewedFriend?.age <= 15 ? '13-15' : viewedFriend?.age <= 17 ? '16-17' : '18+'],
        ['About', viewedFriend?.bio],
        ['Hobbies', viewedFriend?.hobbies?.join(', ')],
        ['Games', viewedFriend?.games?.join(', ')],
      ].map(([label, value]) => (
        <View key={label} style={{
          backgroundColor: '#292344',
          padding: 15,
          borderRadius: 12,
          marginBottom: 10,
        }}>
          <Text style={{ color: '#A78BFA', fontSize: 13 }}>{label}</Text>
          <Text style={{ color: 'white', fontSize: 16, marginTop: 5 }}>
            {value || 'Not specified'}
          </Text>
        </View>
      ))}
    </View>

    <TouchableOpacity
      style={styles.button}
      onPress={() => {
        setFriendSearch('');
        setSearchResults([]);
        setSearching(false);
        setScreen('friends');
      }}
    >
      <Text style={styles.buttonText}>Back to Friends</Text>
    </TouchableOpacity>
  </ScrollView>
) : screen === 'profile' ? (
  <ScrollView
    contentContainerStyle={{
      flexGrow: 1,
      padding: 25,
      paddingTop: 55,
      backgroundColor: '#0D0D1A',
    }}
  >
    <Text style={styles.logo}>My Profile</Text>

    <Text style={styles.description}>
      Customize your Loopin profile
    </Text>
    <TouchableOpacity
  onPress={handlePickImage}
  style={{ alignItems: 'center', marginTop: 25, marginBottom: 20 }}
>
  {avatarUrl ? (
    <Image
      source={{ uri: avatarUrl }}
      style={{
        width: 120,
        height: 120,
        borderRadius: 60,
      }}
    />
  ) : (
    <View style={{
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: '#292344',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: '#A78BFA',
    }}>
      <Ionicons name="camera" size={40} color="#A78BFA" />
    </View>
  )}

  <Text style={{ color: '#A78BFA', marginTop: 10 }}>
    Change Profile Picture
  </Text>
</TouchableOpacity>
    <Text style={[styles.description, { marginTop: 30 }]}>
  Username
</Text>

<TextInput
  style={styles.input}
  placeholder="Your username"
  placeholderTextColor="#888899"
  value={username}
  onChangeText={setUsername}
/>

<Text style={[styles.description, { marginTop: 20 }]}>
  Country
</Text>

<Picker
  selectedValue={countryCode}
  onValueChange={(value) => {
    const selectedCountry = Country.getAllCountries().find(
      (item) => item.isoCode === value
    );

    setCountryCode(value);
    setCountry(selectedCountry?.name || '');
    setCity('');
    setAvailableCities(
      value ? City.getCitiesOfCountry(value) || [] : []
    );
  }}
  style={[styles.input, { color: 'white' }]}
  dropdownIconColor="#A78BFA"
>
  <Picker.Item label="Choose your country" value="" />

  {Country.getAllCountries().map((item) => (
    <Picker.Item
      key={item.isoCode}
      label={item.name}
      value={item.isoCode}
    />
  ))}
</Picker>

<Text style={[styles.description, { marginTop: 20 }]}>
  City
</Text>

<Text style={[styles.description, { marginTop: 20 }]}>
  City
</Text>

<TextInput
  style={styles.input}
  placeholder="Search for your city..."
  placeholderTextColor="#888899"
  value={citySearch}
  onChangeText={(text) => {
    setCitySearch(text);
    setCity('');
  }}
  editable={countryCode !== ''}
/>

{citySearch.length > 0 && !city && (
  <View style={{
    backgroundColor: '#292344',
    borderRadius: 12,
    marginTop: 5,
    maxHeight: 250,
  }}>
    {filteredCities.map((item, index) => (
      <TouchableOpacity
        key={`${item.name}-${index}`}
        onPress={() => {
          setCity(item.name);
          setCitySearch(item.name);
        }}
        style={{
          padding: 15,
          borderBottomWidth: 1,
          borderBottomColor: '#44405A',
        }}
      >
        <Text style={{ color: 'white', fontSize: 16 }}>
          {item.name}
        </Text>
      </TouchableOpacity>
    ))}
  </View>
)}
<Text style={[styles.description, { marginTop: 20 }]}>
  Age
</Text>

<TextInput
  style={styles.input}
  placeholder="Your age"
  placeholderTextColor="#888899"
  keyboardType="number-pad"
  value={age}
onChangeText={setAge}
/>
<Text style={[styles.description, { marginTop: 25 }]}>
  Hobbies
</Text>

<View style={{
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'center',
  marginTop: 10,
}}>
  {[
    'Gaming',
    'Drawing',
    'Music',
    'Coding',
    'Anime',
    'Sports',
    'Reading',
    'Photography',
    'Technology',
    'Movies',
    'Cooking',
    'Writing',
    'Collecting',
    'Traveling',
    'Fashion',
    'Science',
    'History',
    'Geography',
    'Cars',
    'Fitness/Gym',
    'Nature',
    'Design',
  ].map((hobby) => {
    const selected = hobbies.includes(hobby);

    return (
      <TouchableOpacity
        key={hobby}
        onPress={() => {
          setHobbies(current =>
            selected
              ? current.filter(item => item !== hobby)
              : [...current, hobby]
          );
        }}
        style={{
          backgroundColor: selected ? '#A78BFA' : '#292344',
          paddingVertical: 10,
          paddingHorizontal: 16,
          borderRadius: 20,
          margin: 5,
        }}
      >
        <Text style={{
          color: 'white',
          fontWeight: 'bold',
        }}>
          {hobby}
        </Text>
      </TouchableOpacity>
    );
  })}
</View>
{hobbies.includes('Gaming') && (
  <View style={{ marginTop: 20 }}>
    <Text style={[styles.description, { marginTop: 10 }]}>
      Games I play
    </Text>

    <Text style={{
      color: '#999',
      fontSize: 13,
      textAlign: 'center',
      marginBottom: 10,
    }}>
      Select all the games you enjoy.
    </Text>

    <View style={{
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
    }}>
      {[
        'Minecraft',
        'Roblox',
        'Fortnite',
        'Valorant',
        'Counter-Strike 2',
        'GTA V',
        'Undertale',
        'Deltarune',
        'Terraria',
        'Stardew Valley',
        'League of Legends',
        'Overwatch 2',
        'Among Us',
        'Rocket League',
        'Other',
      ].map((game) => {
        const selected = games.includes(game);

        return (
          <TouchableOpacity
            key={game}
            onPress={() => {
              setGames(current =>
                selected
                  ? current.filter(item => item !== game)
                  : [...current, game]
              );
            }}
            style={{
              backgroundColor: selected ? '#A78BFA' : '#292344',
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: 20,
              margin: 5,
            }}
          >
            <Text style={{
              color: 'white',
              fontWeight: 'bold',
            }}>
              {game}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
)}
<TouchableOpacity
  style={styles.button}
  onPress={handleSaveProfile}
>
  <Text style={styles.buttonText}>Save Changes</Text>
</TouchableOpacity>
    <TouchableOpacity onPress={() => setScreen('home')}>
      <Text style={[styles.loginText, { fontSize: 22, marginTop: 40 }]}>
        Back
      </Text>
    </TouchableOpacity>
  </ScrollView>
) : screen === 'friends' ? (
  <ScrollView contentContainerStyle={{
    flexGrow: 1,
    padding: 25,
    paddingTop: 55,
    backgroundColor: '#0D0D1A',
  }}>
    <Text style={styles.logo}>Friends</Text>

    <Text style={styles.description}>
      Find people by their username
    </Text>

    <TextInput
      style={styles.input}
      placeholder="Search usernames..."
      placeholderTextColor="#888899"
      value={friendSearch}
      onChangeText={setFriendSearch}
    />

    <TouchableOpacity
      style={styles.button}
      onPress={handleSearchFriends}
    >
      <Text style={styles.buttonText}>
        {searching ? 'Searching...' : 'Search'}
      </Text>
    </TouchableOpacity>

    {searchResults.map((person) => (
      <View
        key={person.id}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#292344',
          padding: 12,
          borderRadius: 12,
          marginTop: 12,
        }}
      >
        {person.avatar_url ? (
          <Image
            source={{ uri: person.avatar_url }}
            style={{ width: 45, height: 45, borderRadius: 25 }}
          />
        ) : (
          <FontAwesome
            name="user-circle-o"
            size={40}
            color="#A78BFA"
          />
        )}

        <Text style={{
          color: 'white',
          marginLeft: 12,
          fontSize: 16,
        }}>
          {person.username}
        </Text>
        <TouchableOpacity
  onPress={async () => {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase
      .from('friend_requests')
      .insert({
        sender_id: user.id,
        receiver_id: person.id,
      });

    if (error) {
      Alert.alert('Request failed', error.message);
      return;
    }

    Alert.alert('Success', 'Friend request sent!');
  }}
  style={{
    marginLeft: 'auto',
    backgroundColor: '#A78BFA',
    padding: 10,
    borderRadius: 8,
  }}
>
  <Text style={{ color: '#0D0D1A', fontWeight: 'bold' }}>
    Add Friend
  </Text>
</TouchableOpacity>
      </View>
    ))}

<Text style={{
  color: 'white',
  fontSize: 20,
  fontWeight: 'bold',
  marginTop: 35,
  marginBottom: 12,
}}>
  Group chats
</Text>

<TouchableOpacity
  style={[styles.button, { marginBottom: 10 }]}
  onPress={() => { setShowCreateGroup(value => !value); setSelectedFriends([]); }}
>
  <Text style={styles.buttonText}>{showCreateGroup ? 'Cancel group creation' : '+ Create a group chat'}</Text>
</TouchableOpacity>

{showCreateGroup && (
  <View style={{ backgroundColor: '#19182B', borderColor: '#514078', borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 14 }}>
    <TextInput
      value={groupName}
      onChangeText={setGroupName}
      placeholder="Group name..."
      placeholderTextColor="#888899"
      style={[styles.input, { marginBottom: 12 }]}
      maxLength={40}
    />
    <Text style={{ color: '#A1A1B5', marginBottom: 10 }}>Choose at least 2 friends:</Text>
    {myFriends.map(friend => {
      const chosen = selectedFriends.includes(friend.id);
      return (
        <TouchableOpacity
          key={friend.id}
          onPress={() => setSelectedFriends(old => chosen ? old.filter(id => id !== friend.id) : [...old, friend.id])}
          style={{ flexDirection: 'row', alignItems: 'center', padding: 9, borderRadius: 10, backgroundColor: chosen ? '#514078' : '#292344', marginBottom: 7 }}
        >
          {friend.avatar_url
            ? <Image source={{ uri: friend.avatar_url }} style={{ width: 34, height: 34, borderRadius: 17 }} />
            : <FontAwesome name="user-circle-o" size={32} color="#A78BFA" />}
          <Text style={{ color: 'white', marginLeft: 10, flex: 1 }}>{friend.username}</Text>
          <Ionicons name={chosen ? 'checkbox' : 'square-outline'} size={22} color="#A78BFA" />
        </TouchableOpacity>
      );
    })}
    <Text style={{ color: '#A1A1B5', fontSize: 12, marginBottom: 10 }}>{selectedFriends.length} selected</Text>
    <TouchableOpacity onPress={createGroupChat} style={[styles.button, { marginBottom: 0 }]}>
      <Text style={styles.buttonText}>Create group and open chat</Text>
    </TouchableOpacity>
  </View>
)}

<TouchableOpacity
  style={[styles.loginButton, { marginBottom: 8 }]}
  onPress={loadConversations}
>
  <Text style={styles.loginText}>Refresh group chats</Text>
</TouchableOpacity>
{conversations.filter(conversation => conversation.is_group).map(conversation => (
  <TouchableOpacity
    key={conversation.id}
    onPress={async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setCurrentUserId(user.id);
      setSelectedConversation(conversation);
      await loadMessages(conversation.id);
      setScreen('chat');
    }}
    style={{ backgroundColor: '#292344', borderRadius: 12, padding: 14, marginTop: 8, flexDirection: 'row', alignItems: 'center' }}
  >
    <Ionicons name="people-circle-outline" size={30} color="#A78BFA" />
    <View style={{ marginLeft: 10, flex: 1 }}>
      <Text style={{ color: 'white', fontWeight: '700' }}>{conversation.name || 'Group chat'}</Text>
      <Text style={{ color: '#A1A1B5', fontSize: 12, marginTop: 3 }}>Group conversation</Text>
    </View>
    <Ionicons name="chevron-forward" size={20} color="#A78BFA" />
  </TouchableOpacity>
))}
{conversations.filter(conversation => conversation.is_group).length === 0 && (
  <Text style={{ color: '#77778D', fontSize: 13, marginBottom: 12 }}>Your group chats will appear here.</Text>
)}

<Text style={{
  color: 'white',
  fontSize: 20,
  fontWeight: 'bold',
  marginTop: 24,
  marginBottom: 15,
}}>
  My Friends
</Text>

<TouchableOpacity
  style={styles.button}
  onPress={loadMyFriends}
>
  <Text style={styles.buttonText}>Refresh Friends</Text>
</TouchableOpacity>

{myFriends.map((friend) => (
  <View
    key={friend.id}
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#292344',
      padding: 12,
      borderRadius: 12,
      marginTop: 12,
    }}
  >
 <TouchableOpacity
  onPress={() => {
  setFriendSearch('');
  setSearchResults([]);
  setSearching(false);
  setViewedFriend(friend);
  setScreen('friendProfile');
}}
  style={{
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  }}
>
  {friend.avatar_url ? (
    <Image
      source={{ uri: friend.avatar_url }}
      style={{ width: 45, height: 45, borderRadius: 25 }}
    />
  ) : (
    <FontAwesome
      name="user-circle-o"
      size={40}
      color="#A78BFA"
    />
  )}

  <Text style={{
    color: 'white',
    fontSize: 16,
    marginLeft: 12,
  }}>
    {friend.username}
  </Text>
</TouchableOpacity>

<TouchableOpacity
  onPress={() => openPrivateChat(friend)}
  style={{
    backgroundColor: '#A78BFA',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
  }}
>
  <Text style={{ color: '#0D0D1A', fontWeight: 'bold' }}>Message</Text>
</TouchableOpacity>
<TouchableOpacity
  onPress={() => Alert.alert(
    'Block this account?',
    friend.username + ' will be removed from your friends and discovery.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block account', style: 'destructive', onPress: async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { error } = await supabase.from('user_blocks').insert({
          blocker_id: user.id,
          blocked_id: friend.id,
        });
        if (error) {
          Alert.alert('Could not block account', error.message);
          return;
        }
        setMyFriends(previous => previous.filter(item => item.id !== friend.id));
        Alert.alert('Account blocked', friend.username + ' has been added to your blocked accounts.');
      }},
    ],
  )}
  style={{ marginLeft: 8, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 10, backgroundColor: '#49303D' }}
>
  <Text style={{ color: '#FCA5A5', fontWeight: '700' }}>Block</Text>
</TouchableOpacity>
  </View>
))}
<Text style={{
  color: 'white',
  fontSize: 20,
  fontWeight: 'bold',
  marginTop: 35,
  marginBottom: 15,
}}>
  Incoming Requests
</Text>

<TouchableOpacity
  style={styles.button}
  onPress={loadIncomingRequests}
>
  <Text style={styles.buttonText}>Refresh Requests</Text>
</TouchableOpacity>

{incomingRequests.map((request) => (
  <View
    key={request.id}
    style={{
      backgroundColor: '#292344',
      padding: 15,
      borderRadius: 12,
      marginTop: 12,
    }}
  >
    <Text style={{ color: 'white', fontSize: 16 }}>
      {request.sender?.username || 'Unknown user'}
    </Text>
    <View style={{
  flexDirection: 'row',
  marginTop: 12,
  gap: 10,
}}>
  <TouchableOpacity
    style={{
      backgroundColor: '#A78BFA',
      padding: 10,
      borderRadius: 8,
    }}
    onPress={async () => {
      const { error } = await supabase
        .from('friend_requests')
        .update({ status: 'accepted' })
        .eq('id', request.id);

      if (error) {
        Alert.alert('Error', error.message);
        return;
      }

      setIncomingRequests(previous =>
        previous.filter(item => item.id !== request.id)
      );

      Alert.alert('Success', 'You are now friends!');
    }}
  >
    <Text style={{ color: '#0D0D1A', fontWeight: 'bold' }}>
      Accept
    </Text>
  </TouchableOpacity>

  <TouchableOpacity
    style={{
      backgroundColor: '#514B68',
      padding: 10,
      borderRadius: 8,
    }}
    onPress={async () => {
      const { error } = await supabase
        .from('friend_requests')
        .update({ status: 'declined' })
        .eq('id', request.id);

      if (error) {
        Alert.alert('Error', error.message);
        return;
      }

      setIncomingRequests(previous =>
        previous.filter(item => item.id !== request.id)
      );
    }}
  >
    <Text style={{ color: 'white', fontWeight: 'bold' }}>
      Decline
    </Text>
  </TouchableOpacity>
</View>
  </View>
))}
    <TouchableOpacity
      onPress={() => setScreen('home')}
      style={{ marginTop: 50, padding: 15, alignItems: 'center' }}
    >
      <Text style={[styles.loginText, { fontSize: 20 }]}>
        Back
      </Text>
    </TouchableOpacity>
  </ScrollView>
 ) : screen === 'features' ? (
  <LoopinFeatures onExit={() => setScreen('home')} initialSection={featureSection} />
) : screen === 'suggestions' ? (
  <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 25, paddingTop: 55, backgroundColor: '#0D0D1A' }}>
    <Text style={styles.logo}>Suggestions</Text>

    <Text style={[styles.description, { marginTop: 20, marginBottom: 30 }]}>
      Feel Free to Suggest Anything For Loopin
    </Text>

    <TextInput
      style={[
  styles.input,
  {
    minHeight: 250,
    textAlignVertical: 'top',
    marginBottom: 35,
    paddingTop: 20,
  },
]}
      placeholder="Write your suggestion here..."
      placeholderTextColor="#888899"
      multiline
      value={suggestionMessage}
      onChangeText={setSuggestionMessage}
    />

    <TouchableOpacity
      style={styles.button}
      onPress={async () => {
        if (!suggestionMessage.trim()) {
          Alert.alert('Empty suggestion', 'Please write something first.');
          return;
        }

        const { error } = await supabase
          .from('suggestions')
          .insert({ message: suggestionMessage.trim() });

        if (error) {
          Alert.alert('Error', error.message);
          return;
        }

        setSuggestionMessage('');
        Alert.alert('Thank you!', 'Thank you for helping improve Loopin!');
      }}
    >
      <Text style={styles.buttonText}>Send Suggestion</Text>
    </TouchableOpacity>

    <TouchableOpacity
  onPress={() => setScreen('home')}
  style={{ marginTop: 70, paddingVertical: 15, alignItems: 'center' }}
>
  <Text style={[styles.loginText, { fontSize: 20 }]}>Back</Text>
</TouchableOpacity>
  </ScrollView>
) : screen === 'home' ? (
  <ScrollView
    showsVerticalScrollIndicator={false}
    contentContainerStyle={{
      flexGrow: 1,
      paddingHorizontal: 22,
      paddingTop: 58,
      paddingBottom: 36,
      backgroundColor: '#0D0D1A',
    }}
  >
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View>
        <Text style={{ color: '#A78BFA', fontSize: 13, fontWeight: '800', letterSpacing: 2 }}>YOUR WORLD</Text>
        <Text style={{ color: 'white', fontSize: 34, fontWeight: '900', letterSpacing: -1 }}>loopin.</Text>
      </View>
      <TouchableOpacity
        onPress={() => setScreen('profile')}
        style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: '#292344', borderWidth: 2, borderColor: '#A78BFA', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
      >
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={{ width: 50, height: 50, borderRadius: 25 }} />
        ) : (
          <FontAwesome name="user-circle-o" size={31} color="#A78BFA" />
        )}
      </TouchableOpacity>
    </View>

    <Text style={{ color: '#A1A1B5', fontSize: 15, marginTop: 8 }}>Find your people. Discover your world.</Text>

    <View style={{ backgroundColor: '#19182B', borderColor: '#514078', borderWidth: 1, borderRadius: 22, padding: 20, marginTop: 27 }}>
      <Text style={{ color: '#A78BFA', fontSize: 12, fontWeight: '800', letterSpacing: 1.5 }}>WELCOME TO LOOPIN</Text>
      <Text style={{ color: 'white', fontSize: 23, fontWeight: '800', marginTop: 8 }}>Make today a little more social.</Text>
      <Text style={{ color: '#A1A1B5', fontSize: 14, lineHeight: 21, marginTop: 7 }}>Meet people with shared interests, find communities, and plan online hangouts.</Text>
      <TouchableOpacity onPress={() => { setFeatureSection('menu'); setScreen('features'); }} style={{ backgroundColor: '#A78BFA', borderRadius: 13, padding: 15, alignItems: 'center', marginTop: 16 }}>
        <Text style={{ color: '#0D0D1A', fontSize: 15, fontWeight: '800' }}>Explore Loopin features  →</Text>
      </TouchableOpacity>
    </View>

    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 30, marginBottom: 4 }}>
      <Text style={{ color: 'white', fontSize: 21, fontWeight: '800' }}>Discover</Text>
      <Text style={{ color: '#77778D', fontSize: 12 }}>YOUR NEXT CONNECTION</Text>
    </View>

    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
      {[
        { title: 'Friend Roulette', subtitle: 'Meet someone new', icon: 'shuffle-outline', target: 'roulette' },
        { title: 'Communities', subtitle: 'Find your people', icon: 'people-outline', target: 'communities' },
        { title: 'Hangout', subtitle: 'Plan an online session', icon: 'calendar-outline', target: 'hangout' },
        { title: 'Profile Editor', subtitle: 'Make it yours', icon: 'color-palette-outline', target: 'editor' },
        { title: 'Loopin Shop', subtitle: 'Collect profile themes', icon: 'storefront-outline', target: 'shop' },
        { title: 'Settings & Safety', subtitle: 'Privacy and blocks', icon: 'shield-checkmark-outline', target: 'settings' },
      ].map((item) => (
        <TouchableOpacity
          key={item.title}
          onPress={() => { setFeatureSection(item.target as any); setScreen('features'); }}
          style={{ width: '48%', minHeight: 132, backgroundColor: '#19182B', borderRadius: 18, borderWidth: 1, borderColor: '#383052', padding: 15, marginTop: 12, justifyContent: 'space-between' }}
        >
          <Ionicons name={item.icon as any} size={29} color="#A78BFA" />
          <View>
            <Text style={{ color: 'white', fontSize: 15, fontWeight: '800' }}>{item.title}</Text>
            <Text style={{ color: '#A1A1B5', fontSize: 11, marginTop: 5 }}>{item.subtitle}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>

    <Text style={{ color: 'white', fontSize: 21, fontWeight: '800', marginTop: 30 }}>Your space</Text>
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
      <TouchableOpacity onPress={() => setScreen('friends')} style={{ flex: 1, backgroundColor: '#292344', borderRadius: 15, padding: 16, alignItems: 'center' }}>
        <Ionicons name="people" size={24} color="#C4B5FD" />
        <Text style={{ color: 'white', fontWeight: '700', marginTop: 7 }}>Friends</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setScreen('suggestions')} style={{ flex: 1, backgroundColor: '#292344', borderRadius: 15, padding: 16, alignItems: 'center' }}>
        <Ionicons name="chatbubble-ellipses-outline" size={24} color="#C4B5FD" />
        <Text style={{ color: 'white', fontWeight: '700', marginTop: 7 }}>Suggestions</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setScreen('profile')} style={{ flex: 1, backgroundColor: '#292344', borderRadius: 15, padding: 16, alignItems: 'center' }}>
        <Ionicons name="person-outline" size={24} color="#C4B5FD" />
        <Text style={{ color: 'white', fontWeight: '700', marginTop: 7 }}>Profile</Text>
      </TouchableOpacity>
    </View>

    <TouchableOpacity
      onPress={async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {
          Alert.alert('Logout failed', error.message);
          return;
        }
        setScreen('welcome');
      }}
      style={{ borderWidth: 1, borderColor: '#49304A', borderRadius: 13, padding: 14, alignItems: 'center', marginTop: 28 }}
    >
      <Text style={{ color: '#FCA5A5', fontWeight: '700' }}>Log out</Text>
    </TouchableOpacity>
  </ScrollView>
)  : screen === 'chat' ? (
  <View style={{
    flex: 1,
    width: '100%',
    alignSelf: 'stretch',
    backgroundColor: '#0D0D1A',
    paddingTop: 55,
    paddingHorizontal: 15,
    paddingBottom: 15,
  }}>

    {/* Header */}
<TouchableOpacity
  onPress={() => {
    setFriendSearch('');
    setSearchResults([]);
    setSearching(false);
    setScreen('friends');
  }}
>
  <Text style={{ color: '#A78BFA', fontSize: 18 }}>
    ← Back
  </Text>
</TouchableOpacity>

    <Text style={{
      color: 'white',
      fontSize: 24,
      fontWeight: 'bold',
      marginVertical: 20,
    }}>
      {selectedConversation?.name || 'Chat'}
    </Text>

    {/* Messages */}
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingBottom: 15,
      }}
    >
      {messages.map((message) => {
        const isMine = message.sender_id === currentUserId;

        return (
          <View
            key={message.id}
            style={{
              alignSelf: isMine ? 'flex-end' : 'flex-start',
              backgroundColor: isMine ? '#A78BFA' : '#292344',
              padding: 12,
              borderRadius: 15,
              marginBottom: 10,
              maxWidth: '80%',
            }}
          >
            <Text style={{
              color: isMine ? '#0D0D1A' : 'white',
              fontSize: 16,
            }}>
              {message.content}
            </Text>
          </View>
        );
      })}
    </ScrollView>

    {/* Message input */}
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      width: '100%',
      paddingTop: 10,
    }}>
      <TextInput
        value={newMessage}
        onChangeText={setNewMessage}
        placeholder="Write a message..."
        placeholderTextColor="#999"
        style={{
          flex: 1,
          backgroundColor: '#292344',
          color: 'white',
          paddingHorizontal: 15,
          paddingVertical: 13,
          borderRadius: 12,
          marginRight: 10,
          fontSize: 16,
        }}
      />

      <TouchableOpacity
        onPress={sendMessage}
        style={{
          backgroundColor: '#A78BFA',
          paddingHorizontal: 18,
          paddingVertical: 14,
          borderRadius: 12,
        }}
      >
        <Text style={{
          color: '#0D0D1A',
          fontWeight: 'bold',
        }}>
          Send
        </Text>
      </TouchableOpacity>
    </View>

  </View>
) : (
           <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 25, paddingTop: 55, backgroundColor: '#0D0D1A' }}>
  {/* Header */}
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 35 }}>
    <Text style={styles.logo}>loopin.</Text>

 <TouchableOpacity
  onPress={() => setScreen('profile')}
  style={{
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#292344',
    borderWidth: 2,
    borderColor: '#A78BFA',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  }}
>
  {avatarUrl ? (
    <Image
      source={{ uri: avatarUrl }}
      style={{
        width: 48,
        height: 48,
        borderRadius: 24,
      }}
    />
  ) : (
    <FontAwesome
      name="user-circle-o"
      size={30}
      color="#A78BFA"
    />
  )}
</TouchableOpacity>
  </View>

  <Text style={styles.description}>
    Find your people. Discover your world.
  </Text>

  {/* Alpha 1.2 feature hub */}
  <View style={{
    backgroundColor: '#19182B',
    borderColor: '#A78BFA',
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    marginBottom: 22,
  }}>
    <Text style={{ color: '#A78BFA', fontSize: 12, fontWeight: '800', letterSpacing: 1.2 }}>
      LOOPIN · ALPHA 1.2
    </Text>
    <Text style={{ color: 'white', fontSize: 21, fontWeight: '800', marginTop: 7 }}>
      Your Loopin hub
    </Text>
    <Text style={{ color: '#A1A1B5', fontSize: 14, lineHeight: 21, marginTop: 6 }}>
      Discover people, join communities, create online hangouts, customize your profile and earn points.
    </Text>
    <TouchableOpacity
      onPress={() => setScreen('features')}
      style={{
        backgroundColor: '#A78BFA',
        borderRadius: 13,
        padding: 15,
        alignItems: 'center',
        marginTop: 15,
      }}
    >
      <Text style={{ color: '#0D0D1A', fontSize: 15, fontWeight: '800' }}>
        Explore all new features  →
      </Text>
    </TouchableOpacity>
  </View>

  {/* Main buttons */}
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 30 }}>
    {[
      'Friend Roulette',
      'Communities & Events',
      'Hangout',
      'Map',
      'Editor',
      'Shop',
      'Suggestions',
      'Settings',
    ].map((label) => (
      <TouchableOpacity
        key={label}
        style={{
          width: '48%',
          height: 115,
          backgroundColor: '#19182B',
          borderRadius: 20,
          borderWidth: 1,
          borderColor: '#383052',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 15,
          padding: 10,
        }}
        onPress={() => {
  if (label === 'Suggestions') {
    setScreen('suggestions');
  } else if (['Friend Roulette', 'Communities & Events', 'Hangout', 'Editor', 'Shop', 'Settings'].includes(label)) {
    setScreen('features');
  } else {
    Alert.alert(label, 'This section is coming soon!');
  }
}}
      >
 <View style={{ alignItems: 'center' }}>
<Ionicons
  name={
    label === 'Settings' ? 'settings-outline' :
    label === 'Friend Roulette' ? 'shuffle-outline' :
    label === 'Communities & Events' ? 'people-outline' :
    label === 'Hangout' ? 'calendar-outline' :
    label === 'Map' ? 'map-outline' :
    label === 'Editor' ? 'person-circle-outline' :
    label === 'Shop' ? 'storefront-outline' :
    label === 'Suggestions' ? 'chatbubble-ellipses-outline' :
    'apps-outline'
  }
  size={38}
  color="#A78BFA"
/>

  <Text style={{
    color: '#FFFFFF',
    fontSize: 15,
    marginTop: 10,
    fontWeight: '600',
    textAlign: 'center',
  }}>
    {label}
  </Text>
</View>
      </TouchableOpacity>
    ))}
  </View>

  {/* Log out */}
  <TouchableOpacity
    style={[styles.button, { marginTop: 15 }]}
    onPress={async () => {
      await supabase.auth.signOut();
      setScreen('welcome');
    }}
  >
    <Text style={styles.buttonText}>Log out</Text>
  </TouchableOpacity>
</ScrollView>
      )
}</KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090914',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },
  logo: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#A78BFA',
    letterSpacing: -2,
    textAlign: 'center',
  },
  subtitle: {
    color: '#A1A1B5',
    fontSize: 16,
    marginTop: 5,
    marginBottom: 35,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: '#171727',
    padding: 25,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#30304A',
  },
  welcome: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  description: {
    color: '#A1A1B5',
    fontSize: 15,
    lineHeight: 23,
    marginBottom: 30,
  },
  button: {
    backgroundColor: '#8B5CF6',
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    width: '100%',
    marginTop: 15,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loginButton: {
    padding: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  loginText: {
    color: '#C4B5FD',
    fontSize: 14,
  },
  footer: {
    color: '#65657A',
    fontSize: 12,
    marginTop: 35,
  },
  formContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 30,
  },
  back: {
    color: '#C4B5FD',
    fontSize: 17,
    marginBottom: 25,
  },
  formTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 30,
  },
  input: {
  backgroundColor: '#171727',
  borderWidth: 1,
  borderColor: '#30304A',
  borderRadius: 18,
  paddingHorizontal: 22,
  paddingVertical: 25,
  color: '#FFFFFF',
  fontSize: 20,
  minHeight: 85,
  marginBottom: 22,
},
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#171727',
    borderWidth: 1,
    borderColor: '#30304A',
    borderRadius: 13,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 16,
    color: '#FFFFFF',
    fontSize: 15,
  },
  showButton: {
    color: '#A78BFA',
    fontSize: 14,
    fontWeight: 'bold',
    paddingLeft: 10,
  },
  note: {
    color: '#77778D',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
  },
});