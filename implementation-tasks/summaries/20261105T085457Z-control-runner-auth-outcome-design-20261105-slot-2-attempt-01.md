# control-runner-auth-outcome-design-20261105 実行Summary

- Task: control-runner-auth-outcome-design-20261105
- Worker: slot-2
- Attempt: 3f669a2f-edf8-47ae-abd2-901c3ee2ba8e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-05T08:54:57.040Z

## 実行結果

調査した範囲では、認証の期待失敗を戻り値へ移す方法はある。ただし、Credential rotation は書き込み後の失敗で rollback が必要であり、既存ルートの一部は偽装された code も 401 に変換するため、HTTP 応答の完全な互換性と偽装エラー拒否は同時に満たせない。全呼出元と応答の網羅的な照合は未完了。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: control-plane: 033f0e0089d495ad2168a0c0b6e4bc529a412bf8
- git -C spec rev-parse HEAD: spec: 2584ffb7330d2a5588c901ccf4c5444a4fff5111
- テスト・DB 検証: 契約に従い未実行。ファイル変更、外部接続、DB 操作も行っていない。

## Findings

- 報告（未検証）: 要件の確認: spec/requirements/05-local-runner.md の 8.1、8.6 は Credential の Runner・Owner・Server への紐付け、失効、各通信時の最新権限確認、失効 Runner と古い Execution の更新拒否を要求する。
- 報告（未検証）: 現状の識別: src/control-server/runner-transport/runner-authentication.ts:35 は Error に code を付け、WeakSet に登録された同一オブジェクトだけを認証例外として認識する。同ファイル:79 の private principal brand は別の信頼境界であり、結果型への移行後も維持する。verifyRequest は Credential、Owner、必要な Session と Restore Generation を検証し、resolveConnectedPrincipal は接続中かつ AVAILABLE の Runner を解決する。
- 報告（未検証）: 具体的な rollback の反例: runner-authentication.ts:1009 の finalize は旧 Credential の REVOKED 更新と replacement の ACTIVE 更新を実行した後、それぞれの count を検査する。旧更新が 1、replacement 更新が 0 の場合、失敗値を transaction callback からそのまま返すと旧 Credential の失効が commit される。abort も旧 Credential の rotationHandle を変更した後に replacement の更新件数を検査する。現状は認証例外により両方 rollback される。
- 報告（未検証）: 提案: 更新前に確定できる拒否は transaction 内で明示的な結果にする。更新後に判明する拒否には既存の runner-repository-setup.ts:72 と同様の transaction 内 SAVEPOINT を使用し、失敗時は ROLLBACK TO SAVEPOINT を成功させてから認証失敗結果を返す。rollback や commit 自体が失敗した場合は通常の例外として上位へ伝え、unavailable とする。隔離レベル、Runner lock、CAS と検査順序は維持する。実 DB 上で PostgreSQL と Prisma の動作を確認するまでは実装可能性の確定ではない。
- 報告（未検証）: caller-owned transaction への注意: issueCredential は input.transaction を受け取り、既存 Runner の再認証時には既存 Credential の失効後に新 Credential を作成する。結果値に変えるなら呼出元の登録 transaction が失敗結果を成功として commit しないよう同時に変更する必要がある。unregister は runner-registration-removal.ts:74 で同一 Serializable transaction 内に認証・Owner 比較・失効を置き、競合を最大 2 回再試行する。REVOKED の再送は残存する有効 edge がないことの確認だけで、修復には使わない。
- 報告（未検証）: 既存の小さな例: runner-authentication.ts:1126 の verifyDeviceInTransaction は VERIFIED／AUTHENTICATION_FAILED を返し、DB 例外は伝播する。runner-availability.ts:206 と runner-repository-setup.ts:66 はその結果を利用する。これと同じ呼出境界での明示結果は、例外の見かけから発行元を推測しない。
- 報告（未検証）: 確認済みの HTTP 境界: credentials/route.ts、session/connect/route.ts、unregister/route-implementation.ts、および remote-cancel の claim・results・post-revert-confirmations は発行済み認証失敗を 401、未知または unavailable を各ルートの 503 にする。unregister は成功時 204、入力不正 400。remote-cancel の一部には別の業務エラー応答もある。
- 報告（未検証）: 既存挙動と偽装拒否の衝突: conversation/route-support.ts:25、tasks/{claim,read,decision}/route-implementation.ts、commands/claim/route.ts、messages/route.ts、initial-analysis の各 route、および finalizer/claim・delivery は例外の code を読んで認証失敗を 401 にする。たとえば任意の下流依存が {code: 'RUNNER_AUTHENTICATION_FAILED'} を throw しても現在は 401 になり得る。これを未知例外として拒否すれば少なくともその入力の HTTP 応答は変わる。狭い判断として、この偽装例外に限る応答変更を許容するか、既存の偽装受理を残すかを決める必要がある。なお finalizer/claim・delivery の未知例外は一律 503 ではなく既定で 400、finalizer/route.ts は認証箇所の未知例外を外側へ伝播する。
- 報告（未検証）: 移行案: まず verifyRequest とその直接 route の契約を、信頼された呼出しの戻り値に限る成功／認証失敗の union に移す。未知例外は各ルート固有の既存 fallback へ流し、principal brand と identity 照合を維持する。次に connectSession、unregister、最後に書き込み後の拒否を含む credential rotation と登録側 transaction を、各 transaction の rollback を証明しながら移行する。remote-cancel-production-composition.ts:61 の unavailable 実装と tasks 各 route.ts の injected port 型・test fake も同時に更新する。これは提案であり、完全なファイル一覧は未確定。
- 報告（未検証）: 検証案: tests/unit/awop-07-12-r6-runner-authentication.test.ts の fake transaction は callback を直接実行するため rollback の証明にはならない。fake では期待失敗、未知例外、偽装 code、brand・identity 不一致、ルートごとの status と body を確認する。実 DB では tests/integration/awop-07-12-r6-runner-authentication.test.ts と runner-self-revocation.test.ts を基点に、finalize の両 CAS の片方だけが成功する競合、abort、prepare、再認証発行の途中失敗、接続置換、失効競合、再送、commit／savepoint 失敗時の状態と応答を確認する。必須 integration の skip は成功と扱わない。

## Follow-up

- 偽装された認証失敗 code に対する既存の 401 を変更し、各ルートの未知例外 fallback にすることを許容するか決定する。
- 実装前に、宣言された範囲で登録の issueCredential 注入元、restore invalidation、全 conversation・task・cancel・Finalizer の下流 port と各応答を追加照合する。今回の調査だけでは全 production consumer と HTTP 応答の完全な対応表を保証できない。
- SAVEPOINT 案の実 DB 検証と、必要な fake・integration・型検査は実装後の最終 grouped checks で行う。
