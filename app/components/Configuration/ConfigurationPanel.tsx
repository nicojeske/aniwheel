import CustomButton from "@/app/components/Configuration/CustomButton";
import MediaListStatusSelector from "@/app/components/Configuration/MediaListStatusSelector";
import UsernameInputs from "@/app/components/Configuration/UsernameInputs";
import KofiButton from "@/app/components/KofiButton";
import {UserSelection} from "@/app/models/UserSelection";
import AnimeEntryModel from "@/app/models/AnimeEntry";
import {MediaListStatus} from "@/app/gql/graphql";
import configuration from "@/configuration";
import Link from "next/link";

interface ConfigurationPanelProps {
    userSelection: UserSelection;
    loading: boolean;
    isClient: boolean;
    showWheel: boolean;
    animes: AnimeEntryModel[];
    selectedAnimes: AnimeEntryModel[];
    onSetUsernames: (usernames: string[]) => void;
    onSetWatchState: (state: MediaListStatus) => void;
    onFetchAnimes: () => void;
    onShowWheel: () => void;
}

const ConfigurationPanel: React.FC<ConfigurationPanelProps> = ({
                                                                   userSelection,
                                                                   loading,
                                                                   isClient,
                                                                   showWheel,
                                                                   animes,
                                                                   selectedAnimes,
                                                                   onSetUsernames,
                                                                   onSetWatchState,
                                                                   onFetchAnimes,
                                                                   onShowWheel
                                                               }) => {

    return (
        <>
            <KofiButton isShowing={!showWheel}/>
            <UsernameInputs
                usernames={userSelection.userNames}
                setUsernames={onSetUsernames}
            />
            <MediaListStatusSelector
                selectedWatchState={userSelection.watchState}
                setSelectedWatchState={onSetWatchState}
            />
            <CustomButton
                disabled={loading || (isClient && !userSelection.userNames.some(u => u.trim()))}
                onClick={onFetchAnimes}
                color="secondary"
                text="Fetch animes..."
                disabledText="Please add a user"
                loading={loading}
            />
            {animes && animes.length > 0 && (
                <CustomButton
                    onClick={onShowWheel}
                    text="Open the wheel"
                    color="tertiary"
                    disabled={selectedAnimes.length < 2}
                />
            )}
            {isClient && configuration.enableRooms && (
                <div className="border-t border-gray-700 pt-6 space-y-3">
                    <p className="text-sm text-gray-400">
                        Choosing with friends? Open a room, share the link and watch the same wheel together.
                    </p>
                    <Link
                        href="/r/new"
                        className="block text-center rounded-lg px-4 py-2 font-medium border border-blue-500 text-blue-300 hover:bg-blue-500/10 transition-colors"
                    >
                        Start a room
                    </Link>
                </div>
            )}
        </>
    );
};

export default ConfigurationPanel;