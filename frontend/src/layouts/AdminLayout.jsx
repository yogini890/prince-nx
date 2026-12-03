import React from 'react';import {Outlet} from 'react-router-dom';import AdminHeader from '../components/AdminHeader';import Footer from '../components/Footer';
export default function AdminLayout(){return <div className="admin-layout"><AdminHeader/><Outlet/><Footer/></div>}
