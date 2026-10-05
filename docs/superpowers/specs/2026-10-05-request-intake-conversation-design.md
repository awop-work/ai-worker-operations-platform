# 通常チャットから質問・契約ドラフトへ進める設計

## 目的と根拠

Webで作成したRequestについて、Runner上のAIと会話して必要な情報を確定し、契約ドラフトを表示してRequesterの承認を待てるようにする。Taskの作成・実行は承認後の既存フローに従う。

根拠は [RequestとTask Contract](../../../requirements/03-request-contract.md) の6.1、6.2と冒頭の状態遷移である。AIの返信を受信した事実だけでは、契約が成立したことにしない。

調査では、直近2件でそれぞれ3件の正常な返信を受信・保存している一方、質問とドラフトは作成されず、RequestがREQUEST_INTAKEのままであることを確認した。通常のREQUEST_MESSAGE／REQUEST_ANSWER結果はテキストの保存までで、Supervisorの質問・ドラフト保存処理へ接続されていない。

## 方針

既存の会話配送経路に、検証可能な要件整理結果を追加する。既存のSupervisor proposalとQuestion／Contract Draftの保存・承認規則を再利用する。自然文からAPIが推測して状態を変える方式は採用しない。別のAI呼び出しで毎回返信を再分類する方式も採用しない。

会話の応答は、利用者向けの返信文と、処理上の判断を分ける。判断は「会話継続」「確認質問」「契約ドラフト」のいずれかとし、判断と内容の一致を共有契約で検証する。挨拶だけでは契約ドラフトを作らない。

ドラフトを作成できる基準は、目的、受け入れ条件、対象Repositoryと変更範囲、制約・非目標、検証方法、既知のリスク・判断事項を、未解決の曖昧さや矛盾なく書けることである。内容の不足・矛盾はSupervisorが判断し、schema、参照先、許可範囲、未回答質問と状態・versionの整合はControl Planeが検証する。項目が埋まっただけで十分と判断しない。Repositoryから確認できる情報は参照し、利用者の意図・許可範囲を推測で広げない。承認時点で分からない技術的な事項は、承認する調査範囲やリスクとして明記できる場合に限り残せる。

## 実装範囲

### Protocol

Runnerの通常会話Resultに、質問・契約ドラフトを区別できる構造化結果を定義し、実行時validator、公開export、許容・拒否テストを揃える。認可に使うProject、Requester、Runner、Request version、restore generationなどの値はサーバーが発行したCommandに結び付け、AIの指定で対象を変更できないようにする。

既存のテキストのみのResultは会話表示のために受け入れるが、構造化結果がない場合は状態を進めない。Consumerの固定依存と配布更新を含め、旧Runnerが新契約を理解できると仮定しない。

### Runner

通常のREQUEST_MESSAGE／REQUEST_ANSWERを要件整理用の実行へ接続する。現在のRequest snapshot、会話履歴、未回答質問、既存ドラフト、許可済みリポジトリの参照情報を入力として扱う。

AIは不足情報があれば具体的な質問を、必要情報が揃えば既存Task Contract schemaに沿ったドラフトを返す。構造化結果は送信前に検証し、既存のSecret Scanner、読み取り専用実行、配送の再試行・同一性を維持する。ローカル絶対パスや認証情報を結果へ含めない。

### Control Plane

通常会話Resultの受け入れから既存のSupervisor proposal検証と質問・ドラフト保存処理へ接続し、production compositionに必要なRepositoryを明示的に組み込む。

質問がある場合はREQUEST_INTAKEからCLARIFYINGへ進めて質問を保存する。回答は保存された質問IDと対応付ける。必要情報が揃った場合は所定の状態遷移を経てCONTRACT_DRAFTを保存し、既存の提出処理でAWAITING_REQUESTER_APPROVALへ進める。自動承認は行わない。

状態変更、質問／ドラフト保存、結果の適用記録には、同一トランザクションまたは既存の永続的な再試行規則を使う。保存途中の失敗で結果だけAPPLIEDにしない。重複配送による二重作成、古いRequest version、同時メッセージ、失効したRunner sessionと権限変更を検証する。

### Web

既存の質問・ドラフト・承認表示を使用する。新しい構造化結果を返信文として重複表示しない。必要な表示契約の変更だけを行い、プロフィールやヘルプなどを変更しない。

## 検証と受け入れ

- 不足のある依頼から質問が保存され、RequestがCLARIFYINGとなる。
- その質問への回答を踏まえてドラフトが保存され、AWAITING_REQUESTER_APPROVALとなる。
- 承認前にはTaskやExecutionを作らない。
- 同一結果の再配送で質問・ドラフト・状態遷移が重複しない。
- 不正なschema、古いversion、異なるscope、失効したsession、保存失敗では状態を進めず、再試行可能性を失わない。
- AI CLIの代替プロセスによるRunnerテストと、専用Test DBでのproduction経路の統合テストを実施する。開発DBの既存依頼は書き換え・再送しない。

外部AIでの実測、Apple公証、DMG公開・インストールはこの設計のローカル実装検証とは別の操作である。新しい配布物が必要になることは完了時に明示し、実施時は対象と範囲の許可を確認する。

## 対象外

承認済み契約の変更、Task Plan／Explore／Implementationの設計変更、既存依頼の自動再送、既存データの一括変換、無関係なリファクタリングは行わない。Commit・Pushは依頼されていないため行わない。
