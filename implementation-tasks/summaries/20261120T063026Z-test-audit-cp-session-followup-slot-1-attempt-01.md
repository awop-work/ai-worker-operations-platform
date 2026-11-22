# test-audit-cp-session-followup 実行Summary

- Task: test-audit-cp-session-followup
- Worker: slot-1
- Attempt: ac5934db-c12c-43f4-bfa9-0339ff9d52ae
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T06:30:26.285Z

## 実行結果

静的調査。16登録・生成子登録0。各登録の実行選択はD、テスト内容の価値は下記のとおり個別評価した。Uは近似テストとの厳密な同値性または一意性を確認できないことを意味し、削除推奨ではない。テスト実行・変更・外部接続はしていない。

## 変更Path

- なし

## 検証

- 静的読取・対象テスト名／実装参照の検索: 対象16登録と内部反復、通常checkの選択経路、近似unit/integrationテストを確認。テスト・ビルド・完全HEAD照合は未実施。

## Findings

- 報告（未検証）: 実行選択 D（全16登録に共通）: .github/workflows/ci.yml:33-39 → package.json:22-23,43-45,51-53 のクリーン通常checkは3つの対象tsconfigでコンパイル後、scripts/quality/run-compiled-tests.ts:44-60,80-86,119-125 がdistを探索する。tsconfig.control-plane-tests.json:38-160、tsconfig.repository-remaining.json:33-105、tsconfig.repository-maintenance.json:28-38に対象は含まれず、ファイル名検索でも他のテストからの参照は見つからなかった。既存distを残したローカル実行は別。これはassertionの有効性とは別の評価。baseline指定は926772ffe2e8b13644de942190671860012db6c7だが、提供された開始時git情報の短縮HEAD以外に完全なHEAD照合は行っていない。
- 報告（未検証）: tests/unit/application-session.test.ts:395 — U: 既定idle 60分・absolute 24時間、保存レコードに平文materialがないこと、発行後認証成功。tests/integration/application-session.test.ts:137-164はPrismaでdigest不一致・認証を確認するが、30分設定でdefaultや全レコードの平文非包含を確認しないため完全な代替ではない。
- 報告（未検証）: tests/unit/application-session.test.ts:416 — U: 30分idleでauthenticateのみでは延長せず、明示操作で40分まで延長しabsoluteを維持。:692は操作後の生存を確認するが、読み取りだけで延長しないという同じ障害を検出しない。別の厳密な代替は未確認。
- 報告（未検証）: tests/unit/application-session.test.ts:435 — U: rotateで新旧material差、absolute維持、version増加、旧拒否・新許可。tests/integration/application-session.test.ts:137-164は旧拒否・新許可を実DBで検査するがabsolute/versionを検査しない。単体fake（対象:123-138）はDB原子性を証明しない。
- 報告（未検証）: tests/unit/application-session.test.ts:452 — U: idle期限でnull/EXPIRED、logout成功後の再revoke falseと認証拒否、restore世代変更後null/REVOKED。実DBの期限部分はtests/integration/application-session.test.ts:169-193に近いが、logout再実行とrestore状態を含む全assertionの同一代替は未確認。復元前Sessionの拒否はrequirements/13-decisions.md:34に対応。
- 報告（未検証）: tests/unit/application-session.test.ts:477 — U: 同materialでpurpose変更、environment変更それぞれのdigest不一致。対象:327-355のresolverはnamespace別に別鍵を作るので、同一鍵使用時のドメイン分離やnamespace自体のdigest混入を検出できない。鍵のnamespace分離を観察する価値と仕様上の必要性は未確定。
- 報告（未検証）: tests/unit/application-session.test.ts:505 — U: server clock、TTL定数との差、PENDING、平文非保存、期限1ms前consume成功と期限到達時null/EXPIRED。src/auth/oauth-state-store.ts:22-23はTTL定数を5分に定義するが、テストは定数と比較するため定数と実装がともに変化する5分違反を検出しない。tests/integration/application-session.test.ts:197-250は5分を数値で検査する一方、1ms前成功とEXPIRED状態を確認しない。
- 報告（未検証）: tests/unit/application-session.test.ts:550 — U: 1登録内の入力はprovider、callback、transaction不一致ごとにnull/REVOKED、改ざんnull/PENDING、restore不一致null/EXPIRED、期限到達null/EXPIRED、期限とprovider同時不一致null/EXPIRED。tests/integration/application-session.test.ts:254-302は最初の3種の同じstore公開入力・nullとREVOKED・binding照合欠落に対応するがPrisma境界でありBの同一境界ではない。期限単独は:505と近似するが、登録全体の同値代替ではない。
- 報告（未検証）: tests/unit/application-session.test.ts:631 — U（読み順assertion部分はC）: 1登録内のabsent、purpose不一致、digest不一致、CONSUMEDそれぞれでnull、update禁止、元レコード不変を確認。:645-664のgeneration→row→各propertyの厳密な読み順はprivate実装手順への結合で、意味上の拒否と分離してC。src/auth/oauth-state-store.ts:284-302は対象となるtransaction再読込と拒否を示す。外側clientの元レコード不変assertionは別fakeのtransaction rowの不変を直接証明しない。拒否条件全体の代替は未確認。
- 報告（未検証）: tests/unit/application-session.test.ts:668 — U: 2つの並行consumeの成功1件、CONSUMED、再使用null。tests/integration/application-session.test.ts:306-346は独立Prisma transactionと実DBを使い同様の結果を検査するが、対象の制御fakeと境界が異なりBではない。対象:179-183,215-217のfakeはPostgreSQL isolation/実原子性を証明せず、実DB保証の代替と扱えない。
- 報告（未検証）: tests/unit/application-session.test.ts:692 — U: 45分後に操作、元の60分期限後に認証成功、更新後の期限では操作拒否。:416は更新後時刻を確認するが元期限越えの認証と後の拒否を直接確認しない。厳密な代替未確認。
- 報告（未検証）: tests/unit/application-session.test.ts:705 — U: 50分ごとの操作28回でidleがabsoluteを越えず、24時間ちょうどで操作拒否。28回は1登録内の入力反復。:416は1回の延長とabsolute維持のみで、反復下の上限・境界拒否の代替を証明しない。
- 報告（未検証）: tests/unit/application-session.test.ts:720 — U: 1登録内のgeneration=nullと文字列invalidの2入力でgetCurrentRestoreGenerationがstore unavailable例外。missing/型不正時のfail-closedという同じstore境界と観測を持つ代替は未確認。
- 報告（未検証）: tests/unit/application-session.test.ts:734 — U: 1登録内でundefined、空Uint8Array、resolver例外、空objectを試し、versionの重複排除、try digest null、derive例外、resolverのthisを確認し、別入力の不正environmentは設定例外。:749は3種の現行鍵障害からの公開lookup回復を検査するが、このdigest APIと全観測に一致しない。thisやversion順の検査には実装結合があり、完全な代替未確認。
- 報告（未検証）: tests/unit/application-session.test.ts:749 — U: 1登録内の現行鍵undefined、空Uint8Array、resolver例外の3入力ごとに旧鍵Session認証とOAuth consume成功、再consume null、試行[2,1]を確認。回復の公開結果は有用だが試行順assertionは実装結合を含む。3障害×2公開境界に一致する代替は未確認。
- 報告（未検証）: tests/unit/application-session.test.ts:784 — U: 不正型の現行鍵でSession/OAuth両lookupが設定例外、試行[2]、直接deriveも設定例外。:749はunavailable鍵を旧鍵にfallbackする異なる入力であり代替ではない。例外と旧鍵停止の同じfaultを観測する代替は未確認。
- 報告（未検証）: tests/unit/application-session.test.ts:811 — U: 1登録内の単一lookup例外入力についてSession/OAuthが同一例外を伝播し、旧鍵へ進まず、OAuth transactionを開始しない。試行[2]とtransaction非開始は実装手順への結合を含むが、例外を握りつぶさない観測もある。入力境界と結果を一致させた代替は未確認。
- 報告（未検証）: 比較の限界: tests/unit/application-session-runtime.test.ts:139-178は注入・issueを観測するが今回の大半の失効/consumeを扱わない。実DBのtests/integration/application-session.test.ts:124-139,197-200,306-309はintegrationEnabledによりskipされ得るうえ、上記通常checkのincludeにも該当せず、実行済み・必須ゲートとは主張できない。B/Eは同一境界・入力・結果・faultの具体的同値を確認できず、Fの互換性・移行・動的参照の廃止条件も確認できないため付与しない。

## Follow-up

- Uを解消する場合、対象と候補の同一入力境界・観測・検出faultを照合し、特に実DBの競合保証をunit fakeで置換しないこと。通常CIへの組込みは別途、対象と必要なDBゲートを決めて検討する。
