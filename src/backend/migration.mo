import Map "mo:core/Map";
import Nat "mo:core/Nat";
import List "mo:core/List";
import Text "mo:core/Text";

module {
  // Original types
  type OldTable = {
    id : Nat;
    name : Text;
    active : Bool;
  };

  type SessionStatus = {
    #active;
    #completed;
  };

  type OldSession = {
    id : Nat;
    tableId : Nat;
    tableName : Text;
    startTime : Int;
    endTime : ?Int;
    durationMinutes : ?Nat;
    amount : ?Nat;
    status : SessionStatus;
  };

  type OldPersistent = {
    tables : Map.Map<Nat, OldTable>;
    nextTableId : Nat;
    hourlyRate : Nat;
    sessions : Map.Map<Nat, OldSession>;
    nextSessionId : Nat;
  };

  // New types
  type TableType = {
    #pool;
    #snooker;
  };

  type NewTable = {
    id : Nat;
    name : Text;
    active : Bool;
    tableType : TableType;
  };

  type NewSession = {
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

  type NewPersistent = {
    tables : Map.Map<Nat, NewTable>;
    nextTableId : Nat;
    poolRate : Nat;
    snookerRate : Nat;
    sessions : Map.Map<Nat, NewSession>;
    nextSessionId : Nat;
  };

  // Migration function
  public func run(old : OldPersistent) : NewPersistent {
    let newTables = old.tables.map<Nat, OldTable, NewTable>(
      func(_id, oldTable) {
        {
          oldTable with
          tableType = #snooker; // Default to snooker for all existing tables
        };
      }
    );

    let newSessions = old.sessions.map<Nat, OldSession, NewSession>(
      func(_id, oldSession) {
        {
          oldSession with
          tableType = #snooker; // Default to snooker for all existing sessions
        };
      }
    );

    {
      tables = newTables;
      nextTableId = old.nextTableId;
      poolRate = 6000;
      snookerRate = 10000;
      sessions = newSessions;
      nextSessionId = old.nextSessionId;
    };
  };
};
