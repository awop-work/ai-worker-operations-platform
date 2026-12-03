# review-invite-acceptance-inputs-remainder-dec02 実行Summary

- Task: review-invite-acceptance-inputs-remainder-dec02
- Worker: slot-1
- Attempt: ab51f823-0aeb-42de-beca-0fd78a97ab41
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T13:02:27.392Z

## 実行結果

26d9455 の旧実装と 81a55d6 の Rust 実装を読み取り専用で比較した。対象 export の責務は次のとおり。新しい製品上の具体的不具合は確認できなかったが、保存値の検査範囲と generation の条件には追加確認が必要。

【入力】PreparedInput は検証後の内部型。isPlainRecord と hasOwn は JavaScript オブジェクトの prototype・own property を調べる補助で、prepareInput は要求キーと session キーを厳密に限定し、accessor・undefined・不正な Date、ID、発行済み ProjectContext を拒否する。readNow は時計の例外や無効 Date をエラーにする（旧 src/control-server/invite/invite-acceptance-input.ts:17,41,54,73,113,123,135,190,203）。Rust の HTTP 入力は Input の deny_unknown_fields と String、token_hash、session_actor、DB からの project 解決、DateTime<Utc> と clock_timestamp に分かれる（crates/awop-control-plane/src/invite_accept.rs:19,216,234,246,323、browser_invites.rs:98,119,376）。Rust の型や JSON 経由では JS の prototype、symbol、getter、Proxy、undefined、無効 Date を同じ内部入力として表せない。旧単独契約の発行済み ProjectContext のオブジェクト同一性と applicationSessionId の構文検査に、そのまま対応する Rust の式は確認できない。

【保存値・比較】PreparedInvite は検証済み Invite と派生値の内部型。validateInviteRecord は ID、project、canonical email、role、issuer、hash、status、日時、version を解析し、入力との一致と canonical 値を確認する。constantTimeEqual は UTF-8 byte 長を確認して timingSafeEqual を使う（旧 invite-acceptance-mapping.ts:47,58,78）。Rust の通常経路は token hash と project を SQL の WHERE で結び、取得した invite ID・email・role を検証し、issuer の active admin を JOIN する（invite_accept.rs:216,249,256）。この token の照合は SQL 等値であり旧の constantTimeEqual と同じ式ではない。Rust の当該 SELECT は issuer ID、保存 token hash の形式、version を取り出して再検証しない。保存状態・期限の挙動自体は依頼どおり既比較として扱う。

【検証への受け渡し】inviteContextFromRecord と sessionForVerification は必要な値の projection と Date 複製、isConsumedResult と validateConsumedResult は port の結果を検査し、発行済み同一 ProjectContext、invite・user・restore generation の一致と正の安全整数 generation を要求する（旧 invite-acceptance-mapping.ts:152,164,175,181）。Rust は Target と Actor を was_consumed に直接渡し、確認コード行の email・user・restore generation を比較、成功を bool で返す（invite_accept.rs:108,127,181,202,265）。任意の不正な port 戻り値や偽の ProjectContext は Rust のこの内部境界にはない一方、generation の正値検査が同じ保証になるかは未確認。

【会員・監査】toMembershipGeneration は bigint を安全な非負整数へ変換、membershipRecordIsValid は port 戻り値の project・user・role・active・leftAt・version を検証する（旧 invite-acceptance-mapping.ts:67,239）。Rust は Actor の i64 generation を直接 bind し、membership INSERT の結果を別のレコードとして受け取らない（invite_accept.rs:97,286）。会員作成の成否は既比較として扱う。inviteAcceptanceAuditInput は UUID、actor、invite、event、digest、metadata、generation、時刻を構成し、Rust の append と digest は対応する値を INSERT する（旧 invite-acceptance-mapping.ts:259,270、Rust invite_accept.rs:74,104,304）。

【通常経路との区別】旧の単独 accept は unknown を受けるが、HTTP 経路は code の正確なキーと文字列制約を確認し、認証、token hash、target 解決後に入力を組み立てる（旧 src/app/api/invites/[token]/accept/route-implementation.ts:73,94,100,103,106,111,116,121）。Rust の通常経路も code の文字列・長さ・制御文字を検査してから処理する（invite_accept.rs:323）。したがって上記の JS 内部オブジェクト差だけから HTTP の不具合は断定できない。

## 変更Path

- なし

## 検証

- git show 26d9455:<対象旧ソース> と git show 81a55d6:<対象 Rust ソース> の読み取り・行番号照合: 完了。固定版の入力、mapping、通常の HTTP 経路と Rust の対応式を静的に比較した。git は一時キャッシュを作れない警告を出したが、対象の内容は取得できた。テストや実装は実行していない。

## Findings

- なし

## Follow-up

- validateInviteRecord の parseInviteIssuerUserId、parseInviteTokenHash、parseInviteVersion と、Rust の保存制約・書き込み経路を照合し、不正な保存値が通常経路で到達可能か確認する。
- validateConsumedResult の Number.isSafeInteger(generation) && generation >= 1 に対し、Rust was_consumed の row.try_get("generation") と DB 制約・発行経路が同じ値域を保証するか確認する。
- prepareInput の requireProjectContext、readSession の applicationSessionId 検査と、Rust session_actor／認証済み Actor の生成元および project ID の契約を照合し、通常経路の保証を確定する。
