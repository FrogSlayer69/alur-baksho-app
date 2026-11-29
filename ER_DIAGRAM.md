# Entity-Relationship Diagram — Alur Baksho V2

```mermaid
erDiagram
    V2_PROFILES ||--o{ V2_POSTS : "cooks"
    V2_PROFILES ||--o{ V2_COMMENTS : "writes"
    V2_PROFILES ||--o{ V2_POST_REACTIONS : "reacts"
    V2_PROFILES ||--o{ V2_SAVED_POSTS : "saves"
    V2_PROFILES ||--o{ V2_BOXES : "creates"
    V2_PROFILES ||--o{ V2_BOX_MEMBERS : "joins"
    V2_PROFILES ||--o{ V2_BOX_MESSAGES : "sends"
    V2_PROFILES ||--o{ V2_BOX_CHAT_READS : "reads up to"
    V2_PROFILES ||--o{ V2_NOTIFICATIONS : "receives"
    V2_BOXES ||--o{ V2_BOX_MEMBERS : "has"
    V2_BOXES ||--o{ V2_BOX_INVITES : "invites"
    V2_BOXES ||--o{ V2_POSTS : "scopes"
    V2_BOXES ||--o{ V2_BOX_MESSAGES : "hosts chat"
    V2_BOXES ||--o{ V2_BOX_CHAT_READS : "tracks seen/unseen"
    V2_POSTS ||--o{ V2_COMMENTS : "has"
    V2_COMMENTS ||--o{ V2_COMMENTS : "nested replies"
    V2_POSTS ||--o{ V2_POST_REACTIONS : "receives"
    V2_POSTS ||--o{ V2_SAVED_POSTS : "bookmarked in"
```
