# production-route-guard-review 実行Summary

- Task: production-route-guard-review
- Worker: slot-2
- Attempt: 445ccf96-5723-49a1-842f-a950f3d29131
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-28T17:32:10.787Z

## 実行結果

両ガードは認証・認可・操作能力・Origin などを一つの条件に混在させている。最小の改善は、既存の読み取り順と短絡評価を維持したまま判断を意味単位に分けること。着手前に production 入口の不正依存と優先順位を保護するテストが必要。

## 変更Path

- なし

## 検証

- 静的調査：指定されたソース、要件、production composition テスト、decision-state-maintainability スキルを確認: 完了。契約に従い、テストや DB は実行していない。

## Findings

- 報告（未検証）: 観察 — 共通の取得順：両実装とも Baseline bridge を先に、auth root を次に取得し、それぞれの例外を独立して undefined に変換する。最終的な例外も null に変換し、production 入口は依存不備を 503 とする。根拠：src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts:711、src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:788、src/app/api/projects/[projectId]/baseline-drafts/route-implementation.ts:160、src/app/api/projects/[projectId]/baseline-drafts/[draftId]/route-implementation.ts:498。
- 報告（未検証）: 観察 — Analysis の選択と検証：bridge が object の場合は bridge.baselineAnalysis を優先し、nullish なら bridge 自体を使う。bridge が object でなければ root.baselineAnalysis を読む。candidate の authenticate・authorize は nullish のときだけ root.settings にフォールバックする。start または object の initialAnalysis が必要で、initialAnalysis が object なら top-level start が有効でもその start を検証する。resolveRunnerPrincipal・readiness は undefined または callable、allowedOrigin は文字列必須。readSetup は callable の場合だけ取り込まれ、不正値だけでは拒否しない。根拠：src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts:727、:763、:823。
- 報告（未検証）: 観察 — Analysis の読み取りと優先順位：candidate 等は own data descriptor で読むが、initialAnalysis.start は Reflect.get で読む。start は検証時と後の呼び出し時に再読される。runnerPrincipal は存在確認後に再読される。操作の実行は top-level start が優先される。フォールバックした認証・認可関数も candidate を this として呼ばれる。根拠：src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts:126、:148、:609、:777、:785、:812。
- 報告（未検証）: 観察 — Draft の選択と検証：candidate は bridge の baselineDrafts、baselineDraft、drafts、次いで root の baselineDrafts、baselineDraft の nullish 優先順で選び、選択値が object でなければ bridge 自体を使う。認証・認可は candidate、次に root.settings。repository と lifecycle はそれぞれ別名に nullish フォールバックし、repository または lifecycle の完全な操作集合が必要。repository が有効なら優先される。Origin は文字列、now は undefined または callable が必要で、null は拒否される。根拠：src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:764、:775、:804、:831。
- 報告（未検証）: 観察 — Draft の読み取り順：productionProperty は Reflect.get を使い、例外を undefined にする。repositoryLike は create、edit、submit、confirm、read、history、lifecycleLike は read、history、edit、submit、confirm の順に短絡検証する。検証後の選択時に repositoryLike が再実行され、必要なら lifecycleLike も再実行されるため、getter や Proxy の観測結果が変わり得る。認証・認可のフォールバック関数も candidateRecord を this として呼ぶ。根拠：src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:755、:764、:775、:840、:853。
- 報告（未検証）: 要件との照合：初期解析開始と Baseline 確定は Project Admin、Draft は直接 Baseline に反映せず、途中失敗や競合で後続操作を進めない。Production は同一 Origin。これらはガードの安全性に関連するが、依存形状の別名や property 読み取り回数を要件として規定するものではない。根拠：requirements/08-maps.md:134、:140、:146、requirements/10-deployment-and-quality.md:63。
- 報告（未検証）: 提案 — 同じ関数内で、認証・認可の callable、操作能力、Origin と optional dependency の検証を順序付きの意味単位に区切る。Analysis と Draft の読み取り方式、nullish fallback、関数の this、短絡、反復読み取り、外側の fail-closed catch は維持する。特に検証済み値の一括 snapshot 化や repository 判定のキャッシュは観測可能な挙動を変えるため、このレビューだけを根拠に行わない。小さなローカル条件や既存の lifecycleLike／repositoryLike で十分なら新しいファイルや共通抽象化は不要。
- 報告（未検証）: 不足する安全性の検証 — tests/integration/baseline-analysis-api/production-composition.integration.test.ts:55 は未設定時の Analysis POST と Draft item GET の 503、:74 は実 composition の bridge 公開を確認する。tests/integration/baseline-analysis-api/production-flow.integration.test.ts:471 は factory に composition を直接渡すため production 読み取りガードの成功経路を通さない。対象テストには、部分的に不正な production dependency、両候補がある場合の優先順位、optional now・Origin、getter／Proxy の短絡・再読、フォールバック関数の receiver を保護する確認が見当たらない。
- 報告（未検証）: 提案 — 構造変更に先立ち、production 入口から不正な auth・authorize・操作・Origin・now を代表的に拒否するケース、Analysis で両 start がある場合と不正 initialAnalysis、Draft で repository と lifecycle の優先・検証順を確認するケースを追加する。副作用を記録する getter または Proxy で再読と短絡順を確認し、取得例外時の 503 も確認する。factory の CSRF・role テストは既存の tests/baseline-analysis-api/route.test.ts:418、:774 にあるが、production ガード自体の代替にはならない。
- 報告（未検証）: 未解決 — 対象 read scope 内の要件とテストだけでは、別名や不安定な getter を将来も互換契約として維持すべきかは判断できない。削除や読み取り回数の変更は、利用側と公開・永続化契約を別途確認してから判断する。

## Follow-up

- なし
