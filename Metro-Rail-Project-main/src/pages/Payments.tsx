import { Button } from "@/components/ui/button";
import React, { useState, useEffect } from 'react';
import { FaMoneyBill, FaCalendarAlt, FaRoute, FaTrain } from 'react-icons/fa';
import { apiRequest } from '@/lib/api-config';
import { Link } from 'react-router-dom';
import Layout from '../components/layout/Layout';

interface PaymentRecord {
  id: number;
  amount: string;
  method: string;
  timestamp: string;
  routes: string[];
  status: string;
}

interface Payment {
  id: number;
  amount: number;
  payment_method: string;
  payment_date: string;
  journey_details: string;
  status: string;
}

const Payments: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<string>('all');

  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<PaymentRecord[]>("payments/", { signal: controller.signal })
      .then(records => setPayments(records.slice().reverse().map(record => ({
        id: record.id,
        amount: Number(record.amount),
        payment_method: record.method === "Card" ? "Credit Card" : record.method,
        payment_date: record.timestamp,
        journey_details: record.routes.join(", ") || "Metro fare",
        status: record.status,
      }))))
      .catch((error: Error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, []);

  const filteredPayments = payments.filter(payment => {
    if (filter === 'all') return true;
    return payment.status === filter;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <span className="inline-flex px-2 text-xs font-semibold leading-5 text-green-800 bg-green-100 rounded-full">Completed</span>;
      case 'pending':
        return <span className="inline-flex px-2 text-xs font-semibold leading-5 text-yellow-800 bg-yellow-100 rounded-full">Pending</span>;
      case 'failed':
        return <span className="inline-flex px-2 text-xs font-semibold leading-5 text-red-800 bg-red-100 rounded-full">Failed</span>;
      default:
        return <span className="inline-flex px-2 text-xs font-semibold leading-5 text-gray-800 bg-gray-100 rounded-full">{status}</span>;
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method.toLowerCase()) {
      case 'credit card':
        return <FaMoneyBill className="text-blue-500" />;
      case 'mobile banking':
        return <FaMoneyBill className="text-green-500" />;
      default:
        return <FaMoneyBill className="text-gray-500" />;
    }
  };

  return (
    <Layout isLoggedIn>
      <div className="metro-page">
        <div className="mb-8">
          <h1 className="metro-page-title">Payment History</h1>
          <p className="mt-2 text-gray-600">View and manage your payment transactions</p>
        </div>

        <div role="group" aria-label="Filter payments" className="mb-6 flex flex-wrap gap-2">
          {(["all", "completed", "pending", "failed"] as const).map((status) => (
            <Button
              key={status}
              type="button"
              variant={filter === status ? "default" : "outline"}
              aria-pressed={filter === status}
              onClick={() => setFilter(status)}
              className="capitalize"
            >
              {status}
            </Button>
          ))}
        </div>

        {loadError ? (
          <p role="alert" className="rounded-2xl border bg-card p-5 text-destructive">{loadError}</p>
        ) : isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-16 h-16 border-4 border-t-4 border-blue-500 border-solid rounded-full animate-spin"></div>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-6 text-center bg-white rounded-lg shadow">
            <p className="text-xl text-gray-600">No payment records found.</p>
          </div>
        ) : (
          <div className="overflow-hidden bg-white shadow sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {filteredPayments.map((payment) => (
                <li key={payment.id}>
                  <div className="px-4 py-4 sm:px-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        {getPaymentMethodIcon(payment.payment_method)}
                        <p className="ml-2 text-sm font-medium text-blue-600 truncate">
                          {payment.payment_method} - à§³{payment.amount}
                        </p>
                      </div>
                      <div className="flex flex-shrink-0 ml-2">
                        {getStatusBadge(payment.status)}
                      </div>
                    </div>
                    <div className="mt-2 sm:flex sm:justify-between">
                      <div className="sm:flex">
                        <p className="flex items-center text-sm text-gray-500">
                          <FaRoute className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                          {payment.journey_details}
                        </p>
                      </div>
                      <div className="flex items-center mt-2 text-sm text-gray-500 sm:mt-0">
                        <FaCalendarAlt className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                        <p>
                          {new Date(payment.payment_date).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8 rounded-3xl border bg-card p-6">
          <h2 className="mb-3 text-xl font-semibold">Plan another trip</h2>
          <Button asChild variant="outline">
            <Link to="/schedule"><FaTrain aria-hidden="true" /> View train schedule</Link>
          </Button>
        </div>
      </div>
    </Layout>
  );
};

export default Payments;
