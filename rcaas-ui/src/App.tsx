import './app.css';
import './controls/controls.css';
import {createRouter} from '@solidjs/router';
import ProjectPage from './ProjectPage.tsx';
import StartPage from './start/StartPage.tsx';
import {createTheme, ThemeContext} from './theme.ts';

const Router = createRouter({
    routes: [
        {path: '/', component: StartPage},
        {path: '/:id', component: ProjectPage},
    ]
});

export default function App() {
    return (
        <ThemeContext value={createTheme()}>
            <Router>{props => <>{props.children}</>}</Router>
        </ThemeContext>
    );
}
