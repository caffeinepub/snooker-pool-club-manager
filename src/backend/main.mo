import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Map "mo:core/Map";
import Array "mo:core/Array";
import Runtime "mo:core/Runtime";
import Text "mo:core/Text";
import Int "mo:core/Int";
import Iter "mo:core/Iter";
import Order "mo:core/Order";
import Migration "migration";
import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";

// Apply migration with-upgrade
(with migration = Migration.run)
actor {
  // Integrate authorization
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // User Profile Management
  public type UserProfile = {
    name : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Table Management
  type TableType = {
    #pool;
    #snooker;
  };

  type Table = {
    id : Nat;
    name : Text;
    active : Bool;
    tableType : TableType;
  };

  module Table {
    public func compare(table1 : Table, table2 : Table) : Order.Order {
      switch (Text.compare(table1.name, table2.name)) {
        case (#equal) { Nat.compare(table1.id, table2.id) };
        case (order) { order };
      };
    };
  };

  let tables = Map.empty<Nat, Table>();
  var nextTableId = 1;

  // Pricing (stored in paise/cents)
  var poolRate : Nat = 6000;
  var snookerRate : Nat = 10000;

  func addTableInternal(name : Text, tableType : TableType) : Nat {
    let id = nextTableId;
    let table : Table = {
      id;
      name;
      active = true;
      tableType;
    };
    tables.add(id, table);
    nextTableId += 1;
    id;
  };

  public shared ({ caller }) func addTable(name : Text, tableType : TableType) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    addTableInternal(name, tableType);
  };

  public shared ({ caller }) func editTable(id : Nat, name : Text, tableType : TableType) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    switch (tables.get(id)) {
      case (null) { Runtime.trap("Table not found") };
      case (?table) {
        let updatedTable = {
          id;
          name;
          active = table.active;
          tableType;
        };
        tables.add(id, updatedTable);
      };
    };
  };

  public shared ({ caller }) func deleteTable(id : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    if (not tables.containsKey(id)) {
      Runtime.trap("Table not found");
    };
    tables.remove(id);
  };

  public shared ({ caller }) func setTableActive(id : Nat, active : Bool) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    switch (tables.get(id)) {
      case (null) { Runtime.trap("Table not found") };
      case (?table) {
        let updatedTable = {
          id;
          name = table.name;
          active;
          tableType = table.tableType;
        };
        tables.add(id, updatedTable);
      };
    };
  };

  // Pricing Management
  public shared ({ caller }) func setPoolRate(rate : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    poolRate := rate;
  };

  public shared ({ caller }) func setSnookerRate(rate : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    snookerRate := rate;
  };

  public query ({ caller }) func getPoolRate() : async Nat {
    poolRate;
  };

  public query ({ caller }) func getSnookerRate() : async Nat {
    snookerRate;
  };

  // Session Management
  type SessionStatus = {
    #active;
    #completed;
  };

  type Session = {
    id : Nat;
    tableId : Nat;
    tableName : Text;
    tableType : TableType;
    startTime : Int;
    endTime : ?Int;
    durationMinutes : ?Nat;
    amount : ?Nat;
    status : SessionStatus;
  };

  module Session {
    public func compareByStartTime(session1 : Session, session2 : Session) : Order.Order {
      Int.compare(session2.startTime, session1.startTime); // Descending order
    };
  };

  let sessions = Map.empty<Nat, Session>();
  var nextSessionId = 1;

  public shared ({ caller }) func startSession(tableId : Nat) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    switch (tables.get(tableId)) {
      case (null) { Runtime.trap("Table not found") };
      case (?table) {
        let sessionId = nextSessionId;
        let session : Session = {
          id = sessionId;
          tableId;
          tableName = table.name;
          tableType = table.tableType;
          startTime = Time.now(); // Nanoseconds
          endTime = null;
          durationMinutes = null;
          amount = null;
          status = #active;
        };
        sessions.add(sessionId, session);
        nextSessionId += 1;
        sessionId;
      };
    };
  };

  public shared ({ caller }) func endSession(sessionId : Nat) : async () {
    switch (sessions.get(sessionId)) {
      case (null) { Runtime.trap("Session not found") };
      case (?session) {
        if (session.status == #completed) {
          Runtime.trap("Session already completed");
        };
        let endTime = Time.now();
        let durationNanos : Int = endTime - session.startTime;
        let durationMinutes : Nat = Int.abs(durationNanos / 1_000_000_000) / 60;

        let rate = switch (session.tableType) {
          case (#pool) { poolRate };
          case (#snooker) { snookerRate };
        };

        let amount : Nat = (durationMinutes * rate) / 60;
        let updatedSession = {
          id = sessionId;
          tableId = session.tableId;
          tableName = session.tableName;
          tableType = session.tableType;
          startTime = session.startTime;
          endTime = ?endTime;
          durationMinutes = ?durationMinutes;
          amount = ?amount;
          status = #completed;
        };
        sessions.add(sessionId, updatedSession);
      };
    };
  };

  // History and Analytics
  public query ({ caller }) func getActiveSessions() : async [Session] {
    sessions.values().toArray().filter(func(session) { session.status == #active });
  };

  public query ({ caller }) func getCompletedSessions() : async [Session] {
    sessions.values().toArray().filter(func(session) { session.status == #completed });
  };

  public query ({ caller }) func getSessionsByTable(tableId : Nat) : async [Session] {
    sessions.values().toArray().filter(func(session) { session.tableId == tableId });
  };

  public query ({ caller }) func getSessionsByDateRange(startTime : Int, endTime : Int) : async [Session] {
    sessions.values().toArray().filter(func(session) {
      (session.startTime >= startTime) and (session.startTime <= endTime);
    });
  };

  public query ({ caller }) func getTotalDailyEarnings(day : Int) : async Nat {
    var total : Nat = 0;
    sessions.values().forEach(func(session) {
      switch (session.amount, session.endTime) {
        case (?amount, ?endTime) {
          let sessionDay = endTime / (24 * 60 * 60 * 1_000_000_000);
          if (sessionDay == day) { total += amount };
        };
        case (_, _) {};
      };
    });
    total;
  };

  public query ({ caller }) func getTotalRevenue() : async Nat {
    var total : Nat = 0;
    sessions.values().forEach(func(session) {
      switch (session.amount) {
        case (null) {};
        case (?amount) { total += amount };
      };
    });
    total;
  };

  public query ({ caller }) func getMostUsedTable() : async ?Table {
    let tableCount = Map.empty<Nat, Nat>();

    sessions.values().forEach(func(session) {
      switch (tableCount.get(session.tableId)) {
        case (null) {
          tableCount.add(session.tableId, 1);
        };
        case (?count) {
          tableCount.add(session.tableId, count + 1);
        };
      };
    });

    var maxCount = 0;
    var maxTableId : ?Nat = null;

    tableCount.entries().forEach(func((tableId, count)) {
      if (count > maxCount) {
        maxCount := count;
        maxTableId := ?tableId;
      };
    });

    switch (maxTableId) {
      case (null) { null };
      case (?id) { tables.get(id) };
    };
  };

  public query ({ caller }) func getAllTables() : async [Table] {
    tables.values().toArray().sort();
  };

  public query ({ caller }) func getAllSessions() : async [Session] {
    sessions.values().toArray().sort(Session.compareByStartTime);
  };

  public query ({ caller }) func getDailySessions(day : Int) : async [Session] {
    sessions.values().toArray().filter(func(session) {
      let sessionDay = session.startTime / (24 * 60 * 60 * 1_000_000_000);
      sessionDay == day;
    });
  };

  public query ({ caller }) func getTable(tableId : Nat) : async ?Table {
    tables.get(tableId);
  };

  public query ({ caller }) func getSession(sessionId : Nat) : async ?Session {
    sessions.get(sessionId);
  };
};

